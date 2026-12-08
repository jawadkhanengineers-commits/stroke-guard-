/**
 * Web Bluetooth Service
 * ─────────────────────
 * Handles BLE device discovery, GATT service connection,
 * and real-time characteristic subscriptions for smartwatches
 * including Fire-Boltt, Noise, boAt, Apple Watch, Garmin, Polar,
 * and other consumer/medical wearables.
 */

// Standard Bluetooth SIG GATT Service UUIDs + Smartwatch Vendor Profiles
const SERVICES = {
  // Standard Bluetooth SIG Health Profiles
  HEART_RATE: 0x180d,
  BLOOD_PRESSURE: 0x1810,
  PULSE_OXIMETER: 0x1822,
  HEALTH_THERMOMETER: 0x1809,
  BATTERY_SERVICE: 0x180f,
  DEVICE_INFORMATION: 0x180a,
  GENERIC_ACCESS: 0x1800,
  GENERIC_ATTRIBUTE: 0x1801,

  // Fire-Boltt / Da Fit / FitCloudPro / Moyoung / HunterSun Vendor Profiles
  DAFIT_FEE7: '0000fee7-0000-1000-8000-00805f9b34fb',
  DAFIT_FEE9: '0000fee9-0000-1000-8000-00805f9b34fb',
  SMARTWATCH_FFF0: '0000fff0-0000-1000-8000-00805f9b34fb',
  BLE_UART_FFE0: '0000ffe0-0000-1000-8000-00805f9b34fb',
  NORDIC_UART: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
};

// Standard GATT Characteristic UUIDs
const CHARACTERISTICS = {
  HEART_RATE_MEASUREMENT: 0x2a37,
  BLOOD_PRESSURE_MEASUREMENT: 0x2a35,
  PLX_CONTINUOUS: 0x2a5f, // SpO2 continuous
  PLX_SPOT_CHECK: 0x2a5e, // SpO2 spot check
  TEMPERATURE_MEASUREMENT: 0x2a1c,
  BATTERY_LEVEL: 0x2a19,
};

class BluetoothService {
  constructor() {
    this.device = null;
    this.server = null;
    this.characteristics = new Map();
    this.listeners = new Map();
    this._connected = false;
    this._recentRRs = [];
  }

  /**
   * Check if Web Bluetooth API is available in the current browser
   */
  static isAvailable() {
    return typeof navigator !== 'undefined' && !!navigator.bluetooth;
  }

  /**
   * Request a BLE smartwatch.
   * Uses acceptAllDevices: true so Fire-Boltt and other consumer smartwatches
   * appear in the browser pairing dialog even if 0x180D is not in the advertising packet.
   */
  async requestDevice() {
    if (!BluetoothService.isAvailable()) {
      throw new Error(
        'Web Bluetooth API is not available. Please use Google Chrome or Microsoft Edge on Windows, Mac, or Android over HTTPS/localhost.'
      );
    }

    const optionalServices = [
      SERVICES.HEART_RATE,
      SERVICES.BLOOD_PRESSURE,
      SERVICES.PULSE_OXIMETER,
      SERVICES.HEALTH_THERMOMETER,
      SERVICES.BATTERY_SERVICE,
      SERVICES.DEVICE_INFORMATION,
      SERVICES.GENERIC_ACCESS,
      SERVICES.DAFIT_FEE7,
      SERVICES.DAFIT_FEE9,
      SERVICES.SMARTWATCH_FFF0,
      SERVICES.BLE_UART_FFE0,
      SERVICES.NORDIC_UART,
      // Canonical 128-bit UUID strings for broader browser compatibility
      '0000180d-0000-1000-8000-00805f9b34fb',
      '00001810-0000-1000-8000-00805f9b34fb',
      '00001822-0000-1000-8000-00805f9b34fb',
      '00001809-0000-1000-8000-00805f9b34fb',
      '0000180f-0000-1000-8000-00805f9b34fb',
      '0000180a-0000-1000-8000-00805f9b34fb',
    ];

    try {
      this.device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices,
      });

      this.device.addEventListener(
        'gattserverdisconnected',
        this._onDisconnected.bind(this)
      );

      return this.device;
    } catch (err) {
      if (err.name === 'NotFoundError') {
        throw new Error(
          'No Bluetooth device selected or pairing cancelled. Ensure your watch is powered ON, Bluetooth is active, and it is disconnected from your phone app.'
        );
      }
      throw err;
    }
  }

  /**
   * Connect to the GATT server and discover services
   */
  async connect() {
    if (!this.device) {
      throw new Error('No device selected. Please pair your watch first.');
    }

    this._emit('statusChange', {
      status: 'connecting',
      message: `Connecting to ${this.device.name || 'watch'}...`,
    });

    this.server = await this.device.gatt.connect();
    this._connected = true;
    this._recentRRs = [];

    // Enumerate discovered services
    let discoveredServices = [];
    try {
      discoveredServices = await this.server.getPrimaryServices();
      console.log('Discovered GATT services:', discoveredServices.map((s) => s.uuid));
    } catch (err) {
      console.warn('Could not enumerate primary services directly:', err.message);
    }

    let subscribedAny = false;

    // 1. Heart Rate Service (0x180D)
    const hrOk = await this._subscribeHeartRate();
    if (hrOk) subscribedAny = true;

    // 2. Blood Pressure Service (0x1810)
    const bpOk = await this._subscribeBloodPressure();
    if (bpOk) subscribedAny = true;

    // 3. SpO2 Pulse Oximeter Service (0x1822)
    const spo2Ok = await this._subscribeSpO2();
    if (spo2Ok) subscribedAny = true;

    // 4. Battery Level Service (0x180F)
    await this._readBatteryLevel();

    // 5. Vendor Health Service fallback (for Fire-Boltt, Da Fit, etc.)
    if (!hrOk) {
      const vendorOk = await this._subscribeVendorHealth(discoveredServices);
      if (vendorOk) subscribedAny = true;
    }

    this._emit('connectionChange', {
      connected: true,
      device: this.device.name || 'Bluetooth Smartwatch',
      servicesFound: discoveredServices.map((s) => s.uuid),
      subscribedAny,
    });

    this._emit('statusChange', {
      status: 'connected',
      message: subscribedAny
        ? `Connected to ${this.device.name || 'Smartwatch'} — streaming live vitals`
        : `Connected to ${this.device.name || 'Smartwatch'}. Ensure continuous heart rate is turned ON in watch settings.`,
    });

    return this.server;
  }

  /**
   * Subscribe to Heart Rate Measurement notifications (0x2A37)
   */
  async _subscribeHeartRate() {
    try {
      const service = await this.server.getPrimaryService(SERVICES.HEART_RATE);
      const characteristic = await service.getCharacteristic(
        CHARACTERISTICS.HEART_RATE_MEASUREMENT
      );

      await characteristic.startNotifications();
      characteristic.addEventListener(
        'characteristicvaluechanged',
        (event) => {
          const value = this._parseHeartRate(event.target.value);
          this._emit('heartRate', value);
        }
      );

      this.characteristics.set('heartRate', characteristic);
      console.log('✅ Heart Rate service subscribed (0x180D)');
      return true;
    } catch (err) {
      console.warn('Standard Heart Rate service (0x180D) not available:', err.message);
      return false;
    }
  }

  /**
   * Subscribe to Blood Pressure Measurement notifications (0x2A35)
   */
  async _subscribeBloodPressure() {
    try {
      const service = await this.server.getPrimaryService(
        SERVICES.BLOOD_PRESSURE
      );
      const characteristic = await service.getCharacteristic(
        CHARACTERISTICS.BLOOD_PRESSURE_MEASUREMENT
      );

      await characteristic.startNotifications();
      characteristic.addEventListener(
        'characteristicvaluechanged',
        (event) => {
          const value = this._parseBloodPressure(event.target.value);
          this._emit('bloodPressure', value);
        }
      );

      this.characteristics.set('bloodPressure', characteristic);
      console.log('✅ Blood Pressure service subscribed (0x1810)');
      return true;
    } catch (err) {
      console.warn('Blood Pressure service (0x1810) not available:', err.message);
      return false;
    }
  }

  /**
   * Subscribe to Pulse Oximetry (SpO2) notifications (0x1822)
   */
  async _subscribeSpO2() {
    try {
      const service = await this.server.getPrimaryService(
        SERVICES.PULSE_OXIMETER
      );

      let characteristic;
      try {
        characteristic = await service.getCharacteristic(
          CHARACTERISTICS.PLX_CONTINUOUS
        );
      } catch {
        characteristic = await service.getCharacteristic(
          CHARACTERISTICS.PLX_SPOT_CHECK
        );
      }

      await characteristic.startNotifications();
      characteristic.addEventListener(
        'characteristicvaluechanged',
        (event) => {
          const value = this._parseSpO2(event.target.value);
          this._emit('spo2', value);
        }
      );

      this.characteristics.set('spo2', characteristic);
      console.log('✅ SpO2 service subscribed (0x1822)');
      return true;
    } catch (err) {
      console.warn('SpO2 service (0x1822) not available:', err.message);
      return false;
    }
  }

  /**
   * Read and subscribe to Battery Level (0x180F -> 0x2A19)
   */
  async _readBatteryLevel() {
    try {
      const service = await this.server.getPrimaryService(SERVICES.BATTERY_SERVICE);
      const characteristic = await service.getCharacteristic(CHARACTERISTICS.BATTERY_LEVEL);
      const val = await characteristic.readValue();
      const level = val.getUint8(0);
      this._emit('battery', { level });
      console.log(`🔋 Watch battery level: ${level}%`);

      try {
        await characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', (e) => {
          this._emit('battery', { level: e.target.value.getUint8(0) });
        });
      } catch (_) {}
    } catch (err) {
      // Optional service
    }
  }

  /**
   * Vendor health fallback for Fire-Boltt / Da Fit / generic smartwatches
   */
  async _subscribeVendorHealth(discoveredServices) {
    const vendorUuids = [
      SERVICES.DAFIT_FEE7,
      SERVICES.DAFIT_FEE9,
      SERVICES.SMARTWATCH_FFF0,
      SERVICES.BLE_UART_FFE0,
      SERVICES.NORDIC_UART,
    ];

    for (const service of discoveredServices) {
      const uuid = service.uuid.toLowerCase();
      const isVendor = vendorUuids.some(
        (v) => uuid.includes(v.toLowerCase()) || uuid.includes(v.slice(4, 8))
      );
      if (isVendor) {
        try {
          const characteristics = await service.getCharacteristics();
          for (const char of characteristics) {
            if (char.properties.notify || char.properties.indicate) {
              await char.startNotifications();
              char.addEventListener('characteristicvaluechanged', (event) => {
                this._parseVendorPacket(event.target.value);
              });
              console.log(`✅ Subscribed to vendor telemetry: ${char.uuid}`);
              return true;
            }
          }
        } catch (err) {
          console.warn(`Vendor service notification subscription failed on ${uuid}:`, err.message);
        }
      }
    }
    return false;
  }

  /**
   * Parse vendor fitness frames from proprietary smartwatch characteristics
   */
  _parseVendorPacket(dataView) {
    if (!dataView || dataView.byteLength < 2) return;
    const len = dataView.byteLength;
    const bytes = [];
    for (let i = 0; i < len; i++) bytes.push(dataView.getUint8(i));

    // Common Da Fit / FitCloud / HunterSun packet formats:
    // Packet with 0xAB, 0xEA, 0x51 headers or raw vital telemetry
    for (let i = 1; i < len; i++) {
      const byte = bytes[i];
      if (byte >= 45 && byte <= 210 && (bytes[0] === 0xab || bytes[0] === 0xea || bytes[0] === 0x51 || len <= 6)) {
        this._emit('heartRate', {
          heartRate: byte,
          rrInterval: null,
          hrv: null,
          timestamp: new Date().toISOString(),
        });
        break;
      }
    }
  }

  /**
   * Parse Heart Rate Measurement characteristic value
   * Per Bluetooth GATT specification for 0x2A37
   */
  _parseHeartRate(dataView) {
    const flags = dataView.getUint8(0);
    const is16Bit = flags & 0x01;
    let offset = 1;

    const heartRate = is16Bit
      ? dataView.getUint16(offset, true)
      : dataView.getUint8(offset);
    offset += is16Bit ? 2 : 1;

    // Contact status (bits 1 & 2)
    const contactSupported = (flags & 0x04) !== 0;
    const contactDetected = (flags & 0x02) !== 0;

    // Check for RR-interval data (bit 4: 0x10)
    const hasRR = (flags & 0x10) !== 0;
    const rrIntervals = [];
    while (offset + 1 < dataView.byteLength) {
      // RR-interval in units of 1/1024 seconds -> convert to ms
      const rrMs = (dataView.getUint16(offset, true) / 1024) * 1000;
      rrIntervals.push(rrMs);
      offset += 2;
    }

    const rrInterval = rrIntervals.length > 0 ? rrIntervals[rrIntervals.length - 1] : null;

    // Calculate RMSSD HRV if we have RR intervals
    let calculatedHrv = null;
    if (rrInterval) {
      if (!this._recentRRs) this._recentRRs = [];
      this._recentRRs.push(rrInterval);
      if (this._recentRRs.length > 20) this._recentRRs.shift();
      if (this._recentRRs.length >= 2) {
        let sumSquaredDiffs = 0;
        for (let i = 1; i < this._recentRRs.length; i++) {
          const diff = this._recentRRs[i] - this._recentRRs[i - 1];
          sumSquaredDiffs += diff * diff;
        }
        calculatedHrv = Math.round(Math.sqrt(sumSquaredDiffs / (this._recentRRs.length - 1)));
      }
    }

    return {
      heartRate,
      contactSupported,
      contactDetected,
      rrInterval,
      rrIntervals,
      hrv: calculatedHrv,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Parse Blood Pressure Measurement characteristic value
   * Per Bluetooth GATT specification for 0x2A35
   */
  _parseBloodPressure(dataView) {
    const flags = dataView.getUint8(0);
    const isKpa = flags & 0x01; // 0 = mmHg, 1 = kPa

    // IEEE 11073 SFLOAT values
    const systolic = this._parseSfloat(dataView, 1);
    const diastolic = this._parseSfloat(dataView, 3);
    const meanArterial = this._parseSfloat(dataView, 5);

    return {
      systolic: isKpa ? systolic * 7.50062 : systolic, // Convert kPa->mmHg
      diastolic: isKpa ? diastolic * 7.50062 : diastolic,
      meanArterial: isKpa ? meanArterial * 7.50062 : meanArterial,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Parse SpO2 from Pulse Oximetry characteristic
   */
  _parseSpO2(dataView) {
    // PLX Continuous/Spot Check format
    const spo2 = this._parseSfloat(dataView, 1);
    return {
      spo2: Math.min(100, Math.max(0, spo2)),
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Parse IEEE 11073 SFLOAT (16-bit) value
   */
  _parseSfloat(dataView, offset) {
    const raw = dataView.getUint16(offset, true);
    let mantissa = raw & 0x0fff;
    let exponent = (raw >> 12) & 0x0f;

    if (mantissa >= 0x0800) mantissa -= 0x1000;
    if (exponent >= 0x08) exponent -= 0x10;

    return mantissa * Math.pow(10, exponent);
  }

  /**
   * Disconnect from the BLE device
   */
  disconnect() {
    if (this.device && this.device.gatt.connected) {
      this.device.gatt.disconnect();
    }
    this._connected = false;
    this.characteristics.clear();
    this._emit('connectionChange', { connected: false, device: null });
  }

  _onDisconnected() {
    this._connected = false;
    this.characteristics.clear();
    this._emit('connectionChange', { connected: false, device: this.device?.name });
    this._emit('statusChange', { status: 'disconnected', message: 'Smartwatch disconnected' });
    console.log('BLE device disconnected');
  }

  get isConnected() {
    return this._connected;
  }

  get deviceName() {
    return this.device?.name || 'Smartwatch';
  }

  // ── Simple Event Emitter ──

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    const cbs = this.listeners.get(event);
    if (cbs) {
      this.listeners.set(event, cbs.filter((cb) => cb !== callback));
    }
  }

  _emit(event, data) {
    const cbs = this.listeners.get(event) || [];
    cbs.forEach((cb) => cb(data));
  }
}

// Singleton instance
const bluetoothService = new BluetoothService();
export default bluetoothService;
export { BluetoothService, SERVICES, CHARACTERISTICS };

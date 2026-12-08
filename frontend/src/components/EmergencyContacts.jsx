import { useState } from 'react';

/**
 * EmergencyContacts — List of contacts for alert escalation
 */
export default function EmergencyContacts() {
  const [contacts, setContacts] = useState([
    { name: 'Emergency Services', phone: '911', relationship: 'EMS', initials: '🚑' },
    { name: 'Dr. Smith', phone: '+1-555-0100', relationship: 'Primary Care', initials: 'DS' },
  ]);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const handleAdd = () => {
    if (newName && newPhone) {
      setContacts(prev => [...prev, {
        name: newName,
        phone: newPhone,
        relationship: 'Emergency Contact',
        initials: newName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2),
      }]);
      setNewName('');
      setNewPhone('');
      setShowAdd(false);
    }
  };

  return (
    <div className="card">
      <div className="card__header">
        <span className="card__title">Emergency Contacts</span>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => setShowAdd(!showAdd)}
          style={{ fontSize: '0.7rem' }}
        >
          {showAdd ? '✕ Cancel' : '+ Add'}
        </button>
      </div>

      {showAdd && (
        <div style={{
          marginBottom: '0.75rem',
          padding: '0.75rem',
          background: 'var(--bg-surface-soft)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
        }}>
          <input
            type="text"
            placeholder="Name"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            style={{
              width: '100%',
              padding: '0.45rem 0.65rem',
              marginBottom: '0.45rem',
              background: '#ffffff',
              border: '1px solid var(--border-glow)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem',
              fontFamily: 'Inter, sans-serif',
            }}
          />
          <input
            type="tel"
            placeholder="Phone number"
            value={newPhone}
            onChange={e => setNewPhone(e.target.value)}
            style={{
              width: '100%',
              padding: '0.45rem 0.65rem',
              marginBottom: '0.55rem',
              background: '#ffffff',
              border: '1px solid var(--border-glow)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem',
              fontFamily: 'Inter, sans-serif',
            }}
          />
          <button className="btn btn--primary btn--sm" onClick={handleAdd} style={{ width: '100%' }}>
            Add Contact
          </button>
        </div>
      )}

      <div className="contacts-list">
        {contacts.map((contact, i) => (
          <div className="contact-item" key={i}>
            <div className="contact-item__avatar">{contact.initials}</div>
            <div className="contact-item__info">
              <div className="contact-item__name">{contact.name}</div>
              <div className="contact-item__phone">{contact.phone}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import ApplicationForm from './ApplicationForm';
import { formatDuration, formatPrice, parseInterests } from '../utils/format';

function TourDetailsModal({ tour, onClose }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Закрыть">
          ×
        </button>

        <p className="section-label">{tour.destination_name}</p>
        <h2 id="tour-modal-title">{tour.title}</h2>

        <div className="tour-details">
          <p><strong>Цена:</strong> {formatPrice(tour.price_kgs)}</p>
          <p><strong>Длительность:</strong> {formatDuration(tour.duration_days)}</p>
          <p><strong>Отправление:</strong> {tour.departure_location || 'не указано'}</p>
          {tour.company_name && <p><strong>Компания:</strong> {tour.company_name}</p>}
        </div>

        {tour.description && <p className="tour-description">{tour.description}</p>}

        {parseInterests(tour.interests).length > 0 && (
          <p className="tour-tags">{parseInterests(tour.interests).join(' · ')}</p>
        )}

        <p className="form-note">
          Цена указана в каталоге. Наличие мест и даты отправления уточняются при подтверждении заявки.
        </p>

        <ApplicationForm tourId={tour.id} />
      </div>
    </div>
  );
}

export default TourDetailsModal;

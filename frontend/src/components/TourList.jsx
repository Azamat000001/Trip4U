import TourCard from './TourCard';

function TourList({ tours, onDetails }) {
  return (
    <div className="tour-list">
      {tours.map((tour) => (
        <TourCard key={tour.id} tour={tour} onDetails={onDetails} />
      ))}
    </div>
  );
}

export default TourList;

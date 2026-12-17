function TourFilter({ destinations, selectedDestinationId, onDestinationChange }) {
  return (
    <div className="tour-filter">
      <label htmlFor="destination-filter">Направление:</label>

      <select
        id="destination-filter"
        value={selectedDestinationId}
        onChange={(event) => onDestinationChange(event.target.value)}
      >
        <option value="all">Все</option>
        {destinations.map((destination) => (
          <option key={destination.id} value={destination.id}>
            {destination.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default TourFilter;

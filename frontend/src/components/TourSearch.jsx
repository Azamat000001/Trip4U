function TourSearch({ searchTerm, onSearch }) {
  return (
    <div className="tour-search">
      <input
        type="text"
        placeholder="Найти тур, место или компанию..."
        value={searchTerm}
        onChange={(event) => onSearch(event.target.value)}
      />
    </div>
  );
}

export default TourSearch;

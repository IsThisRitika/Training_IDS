
function HouseCard({ name, color, description }) {
  return (
    <div className="rounded-xl bg-purple-950 p-6 border border-yellow-600">
      <h2 className="text-xl font-bold" style={{ color: color }}>
        {name}
      </h2>
      <p className="mt-2 text-purple-200">{description}</p>
    </div>
  );
}

export default HouseCard;

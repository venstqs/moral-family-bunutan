export function Wishlist({ name, text }: { name: string; text: string }) {
  if (!text) return <p className="wish-empty">{name} has not written a wishlist yet. Check back before you shop.</p>;
  return (
    <div className="wish">
      <h3>{name}’s wishlist</h3>
      <p>{text}</p>
    </div>
  );
}

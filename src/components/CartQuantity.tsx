type CartQuantityProps = {
  label: string;
  quantity: number;
  onChange: (quantity: number) => void;
};

export function CartQuantity({ label, quantity, onChange }: CartQuantityProps) {
  return (
    <span className="stepper stepper--cart" role="group" aria-label={`Quantità: ${label}`}>
      <button
        type="button"
        aria-label={`Togli un pezzo: ${label}`}
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        −
      </button>
      <span aria-live="polite">{quantity}</span>
      <button
        type="button"
        aria-label={`Aggiungi un pezzo: ${label}`}
        onClick={() => onChange(quantity + 1)}
      >
        +
      </button>
    </span>
  );
}

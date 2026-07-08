import { formatPrice, type Listing } from "@/lib/listings";

export default function ListingCard({
  listing,
  compact = false,
}: {
  listing: Listing;
  compact?: boolean;
}) {
  const [from, to] = listing.palette;
  const bedsLabel = listing.beds === 0 ? "Studio" : `${listing.beds} bd`;

  return (
    <article className={`listing-card ${compact ? "listing-card--compact" : ""}`}>
      <div
        className="listing-card__roof"
        style={{
          background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
        }}
        aria-hidden="true"
      >
        <span className="listing-card__emoji">{listing.emoji}</span>
        <span className="listing-card__hood">{listing.neighborhood}</span>
      </div>
      <div className="listing-card__body">
        <div className="listing-card__topline">
          <h3 className="listing-card__title">{listing.title}</h3>
          <p className="listing-card__price">{formatPrice(listing.price)}</p>
        </div>
        <p className="listing-card__specs">
          {bedsLabel} · {listing.baths} ba · {listing.sqm} m² · {listing.city}
        </p>
        {!compact && (
          <>
            <p className="listing-card__desc">{listing.description}</p>
            <ul className="listing-card__features">
              {listing.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </>
        )}
        {compact && (
          <ul className="listing-card__features">
            {listing.features.slice(0, 2).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

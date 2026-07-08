import Chat from "@/components/Chat";
import ListingCard from "@/components/ListingCard";
import { listings } from "@/lib/listings";

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="shell site-header__inner">
          <p className="wordmark">
            PropChat&nbsp;<span className="wordmark__ai">AI</span>
          </p>
          <p className="site-header__pitch">
            AI assistant that turns property listings into conversations
          </p>
        </div>
      </header>

      <main>
        <section className="hero shell">
          <div className="hero__copy">
            <p className="eyebrow">Northgate Realty · Austin, TX</p>
            <h1 className="hero__title">
              Every buyer question,
              <br />
              answered from <em>your</em> listings.
            </h1>
            <p className="hero__sub">
              PropChat AI reads the agency&apos;s live inventory — 15 homes,
              from a $289k Rainey Street micro-loft to a $1.5m Lake Austin
              retreat — and answers like your best agent would. Try it on the
              right: ask about budgets, bedrooms, gardens, or views.
            </p>
            <dl className="hero__facts">
              <div>
                <dt>Listings on file</dt>
                <dd>15</dd>
              </div>
              <div>
                <dt>Price range</dt>
                <dd>$289k – $1.5m</dd>
              </div>
              <div>
                <dt>Availability</dt>
                <dd>24/7</dd>
              </div>
            </dl>
          </div>
          <div className="hero__chat">
            <Chat />
          </div>
        </section>

        <section className="portfolio shell" aria-labelledby="portfolio-title">
          <div className="portfolio__head">
            <h2 id="portfolio-title">The portfolio</h2>
            <p>
              The exact data the assistant works from — nothing more, nothing
              invented.
            </p>
          </div>
          <div className="portfolio__grid">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell">
          <p>
            Built by{" "}
            <a
              href="https://github.com/Ruzzyferr"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ruzzyferr
            </a>{" "}
            — full-stack &amp; AI integration developer
          </p>
          <p className="site-footer__fine">
            Demo project. Northgate Realty is a fictional agency; listings are
            sample data.
          </p>
        </div>
      </footer>
    </>
  );
}

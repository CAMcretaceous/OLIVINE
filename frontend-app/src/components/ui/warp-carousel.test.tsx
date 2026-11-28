import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { WarpCarousel, type WarpCard } from "./warp-carousel";

const cards: WarpCard[] = [
  { title: "First metric", value: "18", unit: "%", footer: "First detail" },
  { title: "Second metric", value: "42", unit: "items", footer: "Second detail" },
];

describe("WarpCarousel", () => {
  it("renders an accessible carousel region and an aria-hidden canvas", () => {
    const markup = renderToStaticMarkup(
      <WarpCarousel cards={cards} autoplay={false} ariaLabel="Usage metrics" />,
    );

    expect(markup).toContain('role="region"');
    expect(markup).toContain('aria-roledescription="carousel"');
    expect(markup).toContain('aria-label="Usage metrics"');
    expect(markup).toContain('<canvas aria-hidden="true"');
  });

  it("announces the default front card to assistive technology", () => {
    const markup = renderToStaticMarkup(
      <WarpCarousel cards={cards} autoplay={false} />,
    );

    expect(markup).toContain("First metric: 18%. First detail");
  });

  it("announces the card selected by defaultIndex", () => {
    const markup = renderToStaticMarkup(
      <WarpCarousel cards={cards} defaultIndex={1} autoplay={false} />,
    );

    expect(markup).toContain("Second metric: 42items. Second detail");
  });
});

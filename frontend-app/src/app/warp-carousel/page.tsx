import type { Metadata } from "next";
import WarpCarouselDemo from "@/components/ui/warp-carousel-demo";

export const metadata: Metadata = {
  title: "Warp Carousel | OLIVINE",
  description: "Interactive Warp Carousel component preview.",
};

export default function WarpCarouselPage() {
  return <WarpCarouselDemo />;
}

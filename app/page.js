import Navbar from "@/components/Navbar";
import HeroScrollVideo from "@/components/HeroScrollVideo";
import Kamar from "@/components/Kamar";
import Sorotan from "@/components/Sorotan";
import Banner from "@/components/Banner";
import Fasilitas from "@/components/Fasilitas";
import Gedung from "@/components/Gedung";
import Footer from "@/components/Footer";
import { HERO_MEDIA } from "@/lib/media";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero scroll-controlled video (detik 0 sampai detik 5) — perpindahan bersih langsung ke Kamar */}
        <HeroScrollVideo
          src={HERO_MEDIA.videoSrc}
          poster={HERO_MEDIA.posterSrc}
          posterAlt={HERO_MEDIA.posterAlt}
          startTime={HERO_MEDIA.startTime}
          endTime={HERO_MEDIA.endTime}
        />

        {/* Pilihan kamar (6.2) dan Sorotan (6.3) */}
        <Kamar />
        <Sorotan />

        {/* Banner ajakan (6.4), Fasilitas (6.5), dan Gedung penginapan (6.6) */}
        <Banner />
        <Fasilitas />
        <Gedung />
      </main>

      {/* Penutup dan Footer (6.7) */}
      <Footer />
    </>
  );
}

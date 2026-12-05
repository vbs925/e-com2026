import Hero from '../components/home/hero';
import Disciplines from '../components/home/disciplines';
import FeaturedDrops from '../components/home/featured-drops';
import Spotlight from '../components/home/spotlight';
import TrustMetrics from '../components/home/trust-metrics';
import Testimonials from '../components/home/testimonials';
import Transmission from '../components/home/transmission';

export default function HomePage() {
  return (
    <>
      <Hero />
      <Disciplines />
      <FeaturedDrops />
      <Spotlight />
      <TrustMetrics />
      <Testimonials />
      <Transmission />
    </>
  );
}

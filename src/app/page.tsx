import { CarPoster } from "@/components/car-poster";
import { Container } from "@/components/layout/container";

// PLACEHOLDER: the "Profile and home" feature replaces this page.
const SAMPLES = [
  { makeName: "Mazda", modelName: "MX-5", year: 2014, vehicleType: "car" },
  { makeName: "Toyota", modelName: "RAV4", year: 2019, vehicleType: "suv" },
  { makeName: "Ford", modelName: "F-150", year: 2011, vehicleType: "truck" },
  { makeName: "Honda", modelName: "Odyssey", year: 2008, vehicleType: "van" },
] as const;

export default function HomePage() {
  return (
    <Container className="py-16">
      <h1 className="max-w-3xl font-display text-5xl leading-[1.05] text-ink-50 sm:text-6xl">
        Every car you&apos;ve owned, <em className="text-accent">honestly</em> reviewed.
      </h1>
      <div className="mt-12 grid grid-cols-2 gap-5 md:grid-cols-4">
        {SAMPLES.map((car) => (
          <CarPoster key={car.modelName} {...car} />
        ))}
      </div>
    </Container>
  );
}

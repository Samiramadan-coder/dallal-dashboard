import Image from "next/image";

// A country's flag beside its name, so it needs no text of its own
export default function CountryFlag({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={20}
      height={14}
      className="h-3.5 w-5 rounded-xs object-cover"
    />
  );
}

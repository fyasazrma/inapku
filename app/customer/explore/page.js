import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ExploreRoomsClient } from "@/components/dashboard/customer/ExploreRoomsClient";

export const metadata = {
  title: "Jelajahi Tipe Kamar — InapKu",
};

async function ExploreContent({ searchParams }) {
  const { allowed } = await requirePageAuth(["CUSTOMER"], "/customer/explore");
  if (!allowed) return null;

  const params = await searchParams;
  const initialRoomTypeId = params?.roomTypeId ? Number(params.roomTypeId) : null;

  const roomTypesRaw = await prisma.roomType.findMany({
    where: { isActive: true },
    orderBy: { pricePerNight: "asc" },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      facilities: {
        where: { facility: { isActive: true } },
        include: { facility: true },
      },
      rooms: {
        where: { status: "AVAILABLE" },
        select: { id: true },
      },
    },
  });

  const roomTypes = roomTypesRaw.map((rt) => ({
    id: rt.id,
    name: rt.name,
    description: rt.description,
    pricePerNight: serializeDecimal(rt.pricePerNight),
    capacity: rt.capacity,
    availableUnitsCount: rt.rooms.length,
    images: rt.images.map((i) => ({
      id: i.id,
      imageUrl: i.imageUrl,
      altText: i.altText,
    })),
    facilities: rt.facilities.map((f) => ({
      id: f.facility.id,
      name: f.facility.name,
    })),
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Eksplorasi Penginapan"
        title="Pilihan Tipe Kamar & Estimasi Biaya"
        subtitle="Bandingkan tipe kamar, fasilitas, dan hitung estimasi DP 30% serta sisa 70% sebelum memesan."
      />
      <ExploreRoomsClient
        roomTypes={roomTypes}
        initialRoomTypeId={initialRoomTypeId}
      />
    </div>
  );
}

export default function CustomerExplorePage({ searchParams }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat pilihan kamar...</div>}>
      <ExploreContent searchParams={searchParams} />
    </Suspense>
  );
}

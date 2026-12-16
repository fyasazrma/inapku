import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { CustomerProfileClient } from "@/components/dashboard/customer/CustomerProfileClient";

export const metadata = {
  title: "Profil Pelanggan — InapKu",
};

async function CustomerProfileContent() {
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    "/customer/profile"
  );
  if (!allowed) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!dbUser) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Identitas Akun"
        title="Profil Saya"
        subtitle="Kelola nama lengkap, nomor telepon, dan alamat untuk memudahkan komunikasi reservasi."
      />
      <CustomerProfileClient
        initialUser={{
          ...dbUser,
          createdAt: dbUser.createdAt.toISOString(),
        }}
      />
    </div>
  );
}

export default function CustomerProfilePage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat profil...</div>}>
      <CustomerProfileContent />
    </Suspense>
  );
}

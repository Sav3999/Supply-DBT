import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import endCredit from "../../../../public/credits/end-credit.jpg";

export const metadata = { title: "End Credit · ระบบคลังวัสดุ แผนกเทคโนโลยีธุรกิจดิจิทัล" };

export default function CreditsPage() {
  return (
    <div className="space-y-4">
      <h1 className="sr-only">End Credit</h1>
      <Image
        src={endCredit}
        alt="ผู้จัดทำระบบคลังวัสดุ DBT"
        priority
        placeholder="blur"
        sizes="(min-width: 1024px) 992px, 100vw"
        className="h-auto w-full rounded-lg shadow-md"
      />
      <div className="text-center">
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          กลับหน้าแรก
        </Link>
      </div>
    </div>
  );
}

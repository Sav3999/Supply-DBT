import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata = { title: "เข้าสู่ระบบ" };

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">เข้าสู่ระบบ</CardTitle>
      </CardHeader>
      <CardContent>
        <LoginForm />
        <p className="text-center text-sm text-muted-foreground">
          ยังไม่มีบัญชี?{" "}
          <Link href="/register" className="text-primary underline underline-offset-4">
            สมัครใช้งาน
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

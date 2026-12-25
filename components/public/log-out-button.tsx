import { Button } from "@/components/ui/button";
import { logOut } from "@/lib/auth/actions";

export function LogOutButton() {
  return (
    <form action={logOut}>
      <Button type="submit" variant="ghost" className="w-full">Log out</Button>
    </form>
  );
}

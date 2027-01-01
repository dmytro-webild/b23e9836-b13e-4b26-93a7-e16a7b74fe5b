import { Outlet } from "react-router-dom";
import NavbarMenuPill from "@/components/navbars/NavbarMenuPill";
import FooterWordmarkLanding from "@/components/sections/footer/FooterWordmarkLanding";

export default function Layout() {
  return (
    <div className="relative isolate min-h-svh flex flex-col bg-background text-foreground" data-button="default" data-card="filled" data-pattern="none">
      <header data-webild-section="Header">
        <NavbarMenuPill
          brand="Stratos Web Design"
          navItems={[
            {
              name: "About",
              href: "#about"
            },
            {
              name: "Services",
              href: "#services"
            },
            {
              name: "Reviews",
              href: "#testimonial"
            },
            {
              name: "FAQ",
              href: "#faq"
            },
            {
              name: "Contact",
              href: "#contact-visit-bento-cells"
            }
          ]}
          contact={{
            text: "725-243-8077",
            href: "tel:7252438077"
          }}
          logoSrc="https://storage.googleapis.com/webild/generated/logos/b23e9836-b13e-4b26-93a7-e16a7b74fe5b-1798789924068.svg"
        />
      </header>
      <main className="flex-grow" data-button="default" data-card="filled" data-pattern="none">
        <Outlet />
      </main>
      <footer data-webild-section="Footer" id="footer" data-section="footer" className="relative z-[45]">
        <FooterWordmarkLanding
          brand="Stratos Web Design"
          links={[
            {
              text: "About",
              href: "#about"
            },
            {
              text: "Contact",
              href: "#contact-visit-bento-cells"
            },
            {
              text: "725-243-8077",
              href: "tel:7252438077"
            },
            {
              text: "Privacy policy",
              href: "#"
            },
            {
              text: "Terms of use",
              href: "#"
            }
          ]}
          tagline="Custom code. Built for growth."
          copyright="© 2027 Stratos Web Design. All rights reserved."
          logoSrc="https://storage.googleapis.com/webild/generated/logos/b23e9836-b13e-4b26-93a7-e16a7b74fe5b-1798789924068.svg"
        />
      </footer>
    </div>
  );
}

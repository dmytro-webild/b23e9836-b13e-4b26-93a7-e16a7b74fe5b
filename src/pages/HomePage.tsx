import HeroShapeSplit from "@/components/sections/hero/HeroShapeSplit";
import AboutStatementBand from "@/components/sections/about/AboutStatementBand";
import ServicesGhostList from "@/components/sections/features/ServicesGhostList";
import TestimonialPortraitQuote from "@/components/sections/testimonial/TestimonialPortraitQuote";
import MetricsPhotoGrow from "@/components/sections/metrics/MetricsPhotoGrow";
import FaqHairlineIndex from "@/components/sections/faq/FaqHairlineIndex";
import ContactVisitBentoCells from "@/components/sections/contact/ContactVisitBentoCells";
import ModelStage from "@/components/kit/ModelStage";
import LoaderWordmarkHandoff from "@/components/loaders/LoaderWordmarkHandoff";

export default function HomePage() {
  return (
    <>
      <ModelStage
        shape="arcs"
        fixed={{
          sm: {
            y: 0.8,
            scale: 0.7
          },
          scroll: {
            rotate: 540,
            tilt: 14,
            scale: 0.08,
            x: 0.05
          }
        }}
        dpr={{
          lg: 1.5,
          sm: 1.25
        }}
      />

      <LoaderWordmarkHandoff
        brand="Stratos Web Design"
      />

      <div id="hero" data-webild-section="HeroShapeSplit" data-webild-section-id="HeroShapeSplit-1" data-section="hero" className="relative z-[45]">
        <HeroShapeSplit
          tag="00 / Stratos"
          title="Custom websites built to move fast and win clients"
          description="Stratos Web Design builds fast, sharp websites for ambitious brands ready to stand out online."
          primaryButton={{
            text: "Start a project",
            href: "#contact-visit-bento-cells"
          }}
          secondaryButton={{
            text: "See our services",
            href: "#services"
          }}
          scrollLabel="Scroll to explore"
          introDelay={1.7}
        />
      </div>

      <div id="about" data-webild-section="AboutStatementBand" data-webild-section-id="AboutStatementBand-1" data-section="about" className="relative z-[45]">
        <AboutStatementBand
          tag="01 / The studio"
          title="Your site should hit as hard as your idea. We skip bloated templates."
          description="Stratos Web Design builds fast, focused websites from scratch, designed to turn curious visitors into real inquiries."
          button={{
            text: "How we build",
            href: "#services"
          }}
          visionTag="02 / Vision"
          items={[
            {
              title: "SPEED"
            },
            {
              title: "CLARITY"
            },
            {
              title: "CRAFT"
            }
          ]}
          line="✦ Clean code. Zero clutter."
        />
      </div>

      <div id="services" data-webild-section="ServicesGhostList" data-webild-section-id="ServicesGhostList-1" data-section="services" className="relative z-[45]">
        <ServicesGhostList
          tag="What we build"
          items={[
            {
              title: "Clean, fast code",
              description: "Lightweight builds that load quickly and scale cleanly as your business grows."
            },
            {
              title: "Conversion layout",
              description: "Clear pages structured to guide visitors straight to calling you or sending a message."
            },
            {
              title: "Every screen",
              description: "Crisp, responsive design that feels effortless on phones, tablets, and desktops.",
              button: {
                text: "Start a project",
                href: "#contact-visit-bento-cells"
              }
            }
          ]}
          description="Sharp code, clear direction. Three pillars behind every Stratos build."
        />
      </div>

      <div id="testimonial" data-webild-section="TestimonialPortraitQuote" data-webild-section-id="TestimonialPortraitQuote-1" data-section="testimonial" className="relative z-[45]">
        <TestimonialPortraitQuote
          label="04 / Client notes"
          title="What clients notice first"
          items={[
            {
              quote: "Our new Stratos site bumped lead inquiries up by 40% in the first quarter.",
              name: "Ethan Foster",
              role: "Founder",
              imageSrc: "https://img.b2bpic.net/free-photo/portrait-stylish-blond-bearded-male-dressed-suit-grey-background_613910-11907.jpg",
              imageAlt: "Portrait of stylish blond bearded male dressed in a suit over grey background."
            },
            {
              quote: "Clean code, fast turnaround, and zero fluff during the whole build.",
              name: "Holly Fletcher",
              role: "CTO",
              imageSrc: "https://img.b2bpic.net/free-photo/modern-businesswoman-calling_23-2147707170.jpg",
              imageAlt: "Modern businesswoman calling"
            },
            {
              quote: "Sharp, modern, and finally matches the level of work we actually do.",
              name: "Daniel Hughes",
              role: "Creative lead",
              imageSrc: "https://img.b2bpic.net/free-photo/headshot-handsome-young-bearded-student-black-hat-smiling-joyfully-listening-music-with-earphones_273609-1961.jpg",
              imageAlt: "Headshot of handsome young bearded student in black hat smiling joyfully, listening music with earphones"
            },
            {
              quote: "They took a messy brief and turned it into a site that just makes sense.",
              name: "Hannah Ramirez",
              role: "Director",
              imageSrc: "https://img.b2bpic.net/free-photo/beautiful-young-woman-posing-grey-wall-holding-tablet-hands_176420-7117.jpg",
              imageAlt: "Beautiful young woman posing over grey wall and holding tablet in hands"
            },
            {
              quote: "Easily the smoothest web project we have run. We will be back for the next one.",
              name: "Kevin Walsh",
              role: "Operations manager",
              imageSrc: "https://img.b2bpic.net/free-photo/pensive-businessman-dressed-elegant-suit-looking-away-correct-his-glasses-while-standing-outdoors-against-skyscraper-background_613910-4080.jpg",
              imageAlt: "Pensive businessman dressed in an elegant suit looking away and correct his glasses while standing outdoors against skyscraper background."
            }
          ]}
        />
      </div>

      <div id="metrics" data-webild-section="MetricsPhotoGrow" data-webild-section-id="MetricsPhotoGrow-1" data-section="metrics" className="relative z-[45]">
        <MetricsPhotoGrow
          tag="05 / Track record"
          title="By the numbers"
          imageSrc="https://img.b2bpic.net/free-photo/tablet-smartphone-with-notebook-grey-table_23-2148036942.jpg"
          imageAlt="Tablet and smartphone with notebook on grey table"
          items={[
            {
              value: 120,
              suffix: "+",
              label: "Sites launched"
            },
            {
              value: 95,
              suffix: "%",
              label: "Repeat clients"
            },
            {
              value: 24,
              suffix: "/7",
              label: "Support window"
            }
          ]}
        />
      </div>

      <div id="faq" data-webild-section="FaqHairlineIndex" data-webild-section-id="FaqHairlineIndex-1" data-section="faq" className="relative z-[45]">
        <FaqHairlineIndex
          tag="06 / Questions"
          title="Quick answers"
          items={[
            {
              title: "How long does a website take to build?",
              description: "Most custom sites ship in 4 to 8 weeks, depending on page count and scope."
            },
            {
              title: "Do you handle ongoing updates?",
              description: "Yes. We offer monthly maintenance packages for edits, speed checks, and updates."
            },
            {
              title: "Can I request changes after launch?",
              description: "Anytime. Send us a message with what you need and we will turn it around quickly."
            },
            {
              title: "Do you redesign existing websites?",
              description: "Yes. We rebuild outdated sites from scratch with streamlined layouts, mobile-ready pages, and faster performance tailored to your business goals."
            },
            {
              title: "How do we get started?",
              description: "Call us directly or send a short note through the contact form with your goals and timeline, and we will follow up with next steps."
            }
          ]}
        />
      </div>

      <div id="contact-visit-bento-cells" data-webild-section="ContactVisitBentoCells" data-webild-section-id="ContactVisitBentoCells-1" data-section="contact-visit-bento-cells">
        <ContactVisitBentoCells
          tag="Ready to build?"
          title="Call us or send an inquiry."
          openTitle="Get in touch"
          findLabel="Studio"
          callLabel="Call us"
          writeLabel="Email us"
          nameLabel="Your name"
          emailLabel="Your email"
          dayLabel="Day"
          timeLabel="Time"
          messageLabel="Project details"
          submitText="Send an inquiry"
          sentText="Inquiry sent, thank you"
          sendingText="Sending..."
          errorText="Not sent, please try again"
          address=""
          phone="725-243-8077"
          email=""
          hours={[]}
          askTime={false}
        />
      </div>
    </>
  );
}

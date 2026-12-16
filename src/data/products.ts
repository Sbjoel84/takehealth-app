import { useSyncExternalStore } from "react";
import type { ImageSource } from "expo-image";

/**
 * TakeHealth's services, plans and prices, as published on the website
 * (src/pages/Services.tsx and src/data/serviceDetails.ts there).
 * Plans and prices here are only the starting copy: src/lib/catalog.ts replaces them with the
 * server's. The single services (`priceList`) and `info` are not on the server, so when one of
 * those changes on the website, change it here too.
 */

export interface ProductPlan {
  id: string;
  name: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  /** Set when the plan came from the server, which means it can be bought. */
  live?: { planId: string; options: PlanOption[] };
}

/** A size of a plan, with its own price. */
interface PlanOption {
  name: string;
  includes: string;
  priceText: string;
}

/** A service as GET /api/services describes it. */
export interface LiveService {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  highlights: string[];
  plans: {
    planId: string;
    name: string;
    description: string;
    priceText: string;
    billingText: string;
    features: string[];
    options: PlanOption[];
  }[];
}

export interface ProductItem {
  name: string;
  description?: string;
  duration?: string;
  price: string;
  period?: string;
}

export interface Product {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: ImageSource | number;
  highlights: string[];
  /** Shown up front, for anything people must not miss. */
  warning?: string;
  plans: ProductPlan[];
  priceList: { title: string; items: ProductItem[] }[];
  info: { title: string; content?: string; bullets?: string[] }[];
}

export const PRODUCTS: Product[] = [
  {
    id: "gym",
    title: "Gym Services",
    tagline: "Move Better. Feel Stronger Live Fully.",
    description:
      "At takehealth Global Ltd, our gym is more than a workout space; it's a results-driven wellness environment designed to help you build strength, flexibility, endurance, and confidence at every stage of your fitness journey.",
    image: require("../../assets/images/services/gym.jpg"),
    highlights: [
      "State-of-the-art equipment",
      "Certified fitness professionals",
      "Personalized programs",
      "Supportive atmosphere",
    ],
    plans: [
      {
        id: "gym-basic",
        name: "BASIC PACKAGE - Move Better",
        price: "₦20,000",
        period: "/ Month",
        description:
          "Perfect for individuals who prefer self-guided workouts with professional facilities.",
        features: [
          "Full gym access (strength, cardio and functional zones)",
          "Use of all standard gym equipment",
          "Clean, safe, and supportive workout environment",
          "Access to member-only fitness tips and updates",
        ],
      },
      {
        id: "gym-premium",
        name: "PREMIUM PACKAGE - Feel Stronger",
        price: "₦30,000",
        period: "/ Month",
        description: "For members who want structure, guidance, and consistent progress.",
        features: [
          "Full gym access",
          "Personal fitness coaching",
          "Customised workout plan",
          "Monthly progress check-ins",
          "Basic fitness assessment",
        ],
      },
      {
        id: "gym-elite",
        name: "ELITE PACKAGE - Live Fully",
        price: "₦40,000",
        period: "/ Month",
        description: "Our most comprehensive gym experience for maximum results and performance.",
        features: [
          "Full gym access",
          "Personal fitness coaching",
          "Comprehensive fitness testing and body assessment",
          "Performance tracking and goal reviews",
          "Priority booking and trainer support",
          "Integrated wellness referrals",
        ],
      },
    ],
    priceList: [
      {
        title: "Core Services",
        items: [
          {
            name: "Monthly Gym Access Fee",
            price: "₦20,000",
            period: "per month",
          },
          {
            name: "Fitness Coaching Fee",
            description: "In addition to gym access",
            price: "₦10,000",
            period: "per month",
          },
          {
            name: "Fitness Test Sessions",
            description: "Available on booking",
            price: "Varies by package",
          },
        ],
      },
    ],
    info: [
      {
        title: "What Makes Our Gym Different",
        content:
          "Whether you are a beginner taking your first steps or an experienced athlete refining performance, our programs are tailored to meet your goals safely and effectively.",
        bullets: [
          "State-of-the-art equipment for strength, cardio, and functional training",
          "Certified fitness professionals with a holistic wellness mindset",
          "Personalized programs based on fitness level, health history, and lifestyle",
          "Supportive, motivating atmosphere that keeps you consistent and accountable",
          "Integrated wellness approach linking fitness with nutrition, rehabilitation, and mental well-being",
        ],
      },
      {
        title: "Physical Fitness Programs",
        content:
          "Our gym floor is fully equipped for strength and resistance training, cardiovascular conditioning, flexibility and mobility exercises, functional fitness for everyday movement, and weight management and body toning. Suitable for beginners, intermediates, and advanced members.",
      },
      {
        title: "Personal Fitness Coaching",
        content:
          "Work one-on-one with a professional fitness coach who designs and supervises your workouts to ensure proper technique, faster results, and injury prevention.",
        bullets: [
          "Personalised workout plans",
          "Exercise supervision and progression tracking",
          "Motivation, accountability, and lifestyle guidance",
          "Goal-specific programs (fat loss, muscle gain, endurance, rehabilitation support)",
        ],
      },
      {
        title: "Fitness Testing & Assessments",
        content:
          "We believe that practical fitness starts with understanding your body. Our fitness tests provide a clear baseline and help track progress over time.",
        bullets: [
          "Body composition analysis (BMI, fat %, muscle mass)",
          "Cardiovascular endurance testing",
          "Strength and flexibility assessments",
          "Functional movement screening",
          "Posture and mobility evaluation",
        ],
      },
      {
        title: "Who This Is For",
        bullets: [
          "Individuals starting their fitness journey",
          "Busy professionals seeking structured workouts",
          "Weight loss or body toning goals",
          "Athletes and fitness enthusiasts",
          "Clients transitioning from rehabilitation to active fitness",
        ],
      },
      {
        title: "Optional Add-Ons",
        content: "Members can enhance any package with:",
        bullets: [
          "Massage therapy & recovery sessions",
          "Nutrition counselling and meal planning",
          "Rehabilitative care programs",
          "Elite sport performance training",
        ],
      },
      {
        title: "Your Fitness, Fully Supported",
        content:
          "Our gym services integrate seamlessly with nutrition counselling, rehabilitative care, massage therapy and recovery services, and elite sport care programs. This ensures your fitness routine supports your total health, not just appearance.",
      },
    ],
  },
  {
    id: "spa",
    title: "Spa and Wellness",
    tagline: "Relax. Refresh. Rejuvenate.",
    description:
      "At takehealth Global Ltd, our Spa & Massage Therapy services are designed to rejuvenate your body, calm your mind, and elevate your confidence. Each treatment complements your physical training and mental wellness journey.",
    image: require("../../assets/images/services/spa.jpg"),
    highlights: [
      "Professional therapists",
      "Premium products",
      "Tranquil environment",
      "Customised treatments",
    ],
    plans: [
      {
        id: "spa-basic",
        name: "BASIC MEMBERSHIP",
        price: "₦80,000",
        period: "/ Month",
        description: "Ideal for light wellness maintenance.",
        features: [
          "2 Swedish or Aromatherapy Massages (60 mins each)",
          "10% discount on additional spa services",
          "Complimentary wellness consultation (quarterly)",
        ],
      },
      {
        id: "spa-premium",
        name: "PREMIUM MEMBERSHIP",
        price: "₦150,000",
        period: "/ Month",
        description: "Perfect for active individuals and professionals.",
        features: [
          "4 Massage Sessions (Swedish, Deep Tissue, or Sports)",
          "1 Body Scrub or Body Wrap",
          "Priority booking and flexible scheduling",
          "15% discount on all spa services",
          "Complimentary wellness consultation (monthly)",
        ],
      },
      {
        id: "spa-elite",
        name: "ELITE MEMBERSHIP",
        price: "₦250,000",
        period: "/ Month",
        description: "Designed for high-performance lifestyles and total rejuvenation.",
        features: [
          "Weekly Massage Therapy (any massage type)",
          "2 Spa Treatments (body scrub or wrap)",
          "1 Signature Relaxation Package monthly",
          "VIP treatment room access",
          "Priority and same-day booking",
          "20% discount on all spa services",
          "Dedicated wellness advisor",
        ],
      },
    ],
    priceList: [
      {
        title: "Massage Therapy Services",
        items: [
          {
            name: "Swedish Massage",
            description:
              "A gentle, full-body massage focused on relaxation and stress relief. Improves circulation, reduces stress, enhances sleep.",
            duration: "60 minutes",
            price: "₦25,000",
          },
          {
            name: "Deep Tissue Massage",
            description:
              "Targets deeper muscle layers to relieve chronic pain and tension. Eases muscle stiffness, improves mobility.",
            duration: "60 minutes",
            price: "₦30,000",
          },
          {
            name: "Sports Massage",
            description:
              "Designed for active individuals and athletes before or after training. Faster recovery, reduced muscle soreness.",
            duration: "60 minutes",
            price: "₦35,000",
          },
          {
            name: "Hot Stone Massage",
            description:
              "Uses heated stones to relax muscles and improve energy flow. Deep relaxation, stress relief.",
            duration: "75 minutes",
            price: "₦40,000",
          },
          {
            name: "Aromatherapy Massage",
            description:
              "Combines essential oils with massage techniques for emotional and physical balance.",
            duration: "60 minutes",
            price: "₦30,000",
          },
        ],
      },
      {
        title: "Spa & Body Care Services",
        items: [
          {
            name: "Body Scrub & Polish",
            description: "Exfoliating treatment to remove dead skin and restore smoothness.",
            duration: "45 minutes",
            price: "₦20,000",
          },
          {
            name: "Body Wrap (Detox / Hydrating)",
            description: "Nourishing wrap to detoxify or deeply moisturise the skin.",
            duration: "60 minutes",
            price: "₦30,000",
          },
          {
            name: "Signature Relaxation Package",
            description:
              "A combination of massage, body scrub, and aromatherapy. Full-body rejuvenation.",
            duration: "2 hours",
            price: "₦55,000",
          },
        ],
      },
    ],
    info: [
      {
        title: "Why Choose takehealth Spa & Massage?",
        content:
          "Our spa environment is serene, hygienic, and professionally managed, ensuring every session delivers relaxation, therapeutic benefit, and measurable wellness outcomes.",
        bullets: [
          "Licensed and experienced therapists",
          "Clean, tranquil, and private environment",
          "Seamless integration with gym, rehab, and mental wellness services",
          "Online booking and easy payment options",
        ],
      },
    ],
  },
  {
    id: "skincare",
    title: "Skin Care Services",
    tagline: "Healthy Skin. Confident You.",
    description:
      "At takehealth Global Ltd, our Skin Care services are designed to do more than improve appearance; they support overall health, confidence, and well-being. Healthy skin reflects what's happening inside the body.",
    image: require("../../assets/images/services/skincare.jpg"),
    highlights: [
      "Advanced treatments",
      "Expert estheticians",
      "Personalised care",
      "Medical-grade products",
    ],
    plans: [
      {
        id: "skincare-basic",
        name: "BASIC GLOW MEMBERSHIP",
        price: "₦30,000",
        period: "/ Month",
        description: "Ideal for maintenance and first-time clients.",
        features: [
          "1 professional facial per month",
          "Quarterly skin assessment",
          "Personalised home-care routine guidance",
          "Member-only treatment discounts",
        ],
      },
      {
        id: "skincare-premium",
        name: "PREMIUM RADIANCE MEMBERSHIP",
        price: "₦75,000",
        period: "/ Month",
        description: "For visible transformation and corrective care.",
        features: [
          "2 professional treatments per month (facials or peels)",
          "Bi-monthly skin analysis",
          "Dermatology consultation (quarterly)",
          "Lifestyle and skincare coaching",
          "Priority booking and exclusive discounts",
        ],
      },
      {
        id: "skincare-elite",
        name: "ELITE LUMINANCE MEMBERSHIP",
        price: "₦150,000",
        period: "/ Month",
        description: "Our most comprehensive skin wellness experience.",
        features: [
          "Unlimited monthly treatments (within care plan)",
          "Monthly dermatology consultations",
          "Advanced corrective and rejuvenation treatments",
          "Full lifestyle, nutrition, and skin health integration",
          "VIP priority access and concierge booking",
        ],
      },
    ],
    priceList: [
      {
        title: "Professional Facials",
        items: [
          {
            name: "Express Facial",
            description: "Quick cleansing and hydration treatment",
            duration: "30 mins",
            price: "₦20,000",
          },
          {
            name: "Signature Facial",
            description: "Deep cleansing, exfoliation, hydration and skin barrier repair",
            duration: "60 mins",
            price: "₦35,000",
          },
          {
            name: "Advanced / Anti-Ageing Facial",
            description: "Anti-ageing and brightening treatments",
            duration: "75 mins",
            price: "₦50,000",
          },
        ],
      },
      {
        title: "Chemical Peels",
        items: [
          {
            name: "Light Peel",
            description: "Mild exfoliation for skin renewal",
            price: "₦40,000",
          },
          {
            name: "Medium Peel",
            description: "Treatment for hyperpigmentation, acne scars, fine lines",
            price: "₦65,000",
          },
          {
            name: "Advanced / Medical-Grade Peel",
            description: "Medical-grade treatment for significant skin concerns",
            price: "₦90,000",
          },
        ],
      },
      {
        title: "Dermatology Consultations",
        items: [
          {
            name: "Initial Consultation",
            description: "Skin analysis, diagnosis, and treatment recommendations",
            price: "₦30,000",
          },
          {
            name: "Follow-up Consultation",
            description: "Progress review and plan adjustment",
            price: "₦20,000",
          },
        ],
      },
      {
        title: "Corrective & Advanced Treatments",
        items: [
          {
            name: "Corrective Treatment Session",
            description: "Anti-ageing, scar and pigmentation management, skin tightening",
            price: "₦60,000 – ₦120,000",
          },
        ],
      },
      {
        title: "Lifestyle & Skin Health Coaching",
        items: [
          {
            name: "One-on-One Skin Health Coaching Session",
            description: "Skincare routines, nutrition, stress management, sleep optimisation",
            price: "₦25,000",
          },
        ],
      },
    ],
    info: [
      {
        title: "Our Approach",
        content:
          "Our skilled aestheticians and dermatology professionals deliver personalised treatments using safe, evidence-based techniques tailored to your skin type, goals, and lifestyle. Whether you're seeking rejuvenation, correction, or maintenance, we help you achieve lasting, natural results.",
        bullets: [
          "Integrated wellness approach (skin, nutrition, stress, lifestyle)",
          "Qualified aestheticians and medical professionals",
          "Personalised treatment plans",
          "Safe, modern, and hygienic environment",
          "Seamless booking and digital support",
        ],
      },
      {
        title: "6-Month Packages",
        content: "Save more with our 6-month membership options:",
        bullets: [
          "Basic Glow: ₦160,000 for 6 months",
          "Premium Radiance: ₦400,000 for 6 months",
          "Elite Luminance: ₦800,000 for 6 months",
        ],
      },
    ],
  },
  {
    id: "dental",
    title: "Dental Care Services",
    tagline: "Smile Better with Us. Lasting Confidence.",
    description:
      "At takehealth Global Ltd, we believe oral health is a vital part of whole-body wellness. A healthy mouth supports proper nutrition, boosts confidence, and reduces the risk of systemic health issues.",
    image: require("../../assets/images/services/dental.jpg"),
    highlights: [
      "Family-friendly care",
      "Modern technology",
      "Comprehensive services",
      "Comfortable environment",
    ],
    plans: [
      {
        id: "dental-basic",
        name: "BASIC DENTAL PLAN",
        price: "₦120,000",
        period: "/ Year",
        description: "Ideal for individuals seeking routine care.",
        features: [
          "1 Dental Consultation",
          "1 Scaling and Polishing",
          "Oral Hygiene Instruction",
          "10% Discount on Fillings and X-Rays",
        ],
      },
      {
        id: "dental-premium",
        name: "PREMIUM DENTAL PLAN",
        price: "₦250,000",
        period: "/ Year",
        description: "For individuals and families prioritising consistent care.",
        features: [
          "2 Dental Consultations",
          "2 Scaling and Polishing Sessions",
          "1 Deep Cleaning (Curettage)",
          "1 Dental X-Ray",
          "15% Discount on Fillings, Whitening and Dentures",
        ],
      },
      {
        id: "dental-elite",
        name: "ELITE DENTAL PLAN",
        price: "₦600,000",
        period: "/ Year",
        description: "Comprehensive dental wellness and cosmetic support.",
        features: [
          "Unlimited Dental Consultations",
          "2 Scaling and Polishing",
          "1 Deep Cleaning (Curettage)",
          "Teeth Whitening (1 Session)",
          "Priority Booking",
          "20% Discount on Crowns, Braces and Veneers",
        ],
      },
    ],
    priceList: [
      {
        title: "Preventive & General Dentistry",
        items: [
          {
            name: "Consultation & Oral Examination",
            price: "₦15,000",
          },
          {
            name: "Scaling & Polishing (Routine Cleaning)",
            price: "₦40,000",
          },
          {
            name: "Curettage (Deep Cleaning / Periodontal Care)",
            price: "₦60,000 – ₦80,000",
          },
          {
            name: "Oral Hygiene Instructions & Preventive Education",
            price: "Included with consultation",
          },
          {
            name: "Dental X-Ray (Per view)",
            price: "₦20,000",
          },
        ],
      },
      {
        title: "Restorative Dentistry",
        items: [
          {
            name: "Permanent Filling",
            price: "₦35,000",
          },
          {
            name: "Temporary Filling",
            price: "₦25,000",
          },
          {
            name: "Crown & Bridge",
            description: "Depending on material and case",
            price: "₦100,000 – ₦180,000",
          },
          {
            name: "Dentures (Removable Teeth)",
            price: "₦50,000",
          },
        ],
      },
      {
        title: "Cosmetic Dentistry",
        items: [
          {
            name: "Teeth Whitening (Professional)",
            price: "₦150,000 – ₦200,000",
          },
          {
            name: "Veneers (Per Case)",
            price: "₦8,000,000 – ₦12,000,000",
          },
          {
            name: "Smile Design Consultation",
            price: "₦30,000",
          },
        ],
      },
      {
        title: "Orthodontics (Braces)",
        items: [
          {
            name: "Fashion Braces",
            price: "₦1,200,000",
          },
          {
            name: "Corrective/Functional Braces",
            description: "Monthly adjustment & monitoring included",
            price: "₦1,500,000 – ₦1,800,000",
          },
        ],
      },
      {
        title: "Tooth Extraction",
        items: [
          {
            name: "Simple Tooth Extraction",
            price: "₦30,000 – ₦40,000",
          },
          {
            name: "Surgical Tooth Extraction",
            description: "Complex cases may attract additional fees",
            price: "₦60,000 – ₦120,000",
          },
        ],
      },
      {
        title: "Gum Disease Management",
        items: [
          {
            name: "Gum Disease Assessment & Treatment Plan",
            price: "₦25,000",
          },
          {
            name: "Non-Surgical Periodontal Therapy",
            price: "₦50,000 – ₦80,000",
          },
          {
            name: "Maintenance & Follow-up Visits (per session)",
            price: "₦20,000",
          },
        ],
      },
      {
        title: "Tooth Sensitivity Treatment",
        items: [
          {
            name: "Sensitivity Assessment & Diagnosis",
            price: "₦15,000",
          },
          {
            name: "Desensitising Treatment (per session)",
            price: "₦25,000 – ₦40,000",
          },
          {
            name: "Protective Sealant Application",
            price: "₦30,000",
          },
        ],
      },
      {
        title: "Bad Breath (Halitosis) Management",
        items: [
          {
            name: "Halitosis Assessment & Oral Health Screening",
            price: "₦20,000",
          },
          {
            name: "Professional Cleaning & Treatment Protocol",
            price: "₦40,000 – ₦60,000",
          },
          {
            name: "Lifestyle & Oral Hygiene Coaching",
            price: "Included",
          },
        ],
      },
      {
        title: "Dental Referrals & Specialist Coordination",
        items: [
          {
            name: "Referral Consultation & Documentation",
            price: "₦20,000",
          },
          {
            name: "Specialist Appointment Coordination & Follow-up",
            price: "₦30,000",
          },
        ],
      },
    ],
    info: [
      {
        title: "Our Approach",
        content:
          "Our Dental Care services combine preventive, restorative, and cosmetic dentistry in a comfortable, client-focused environment, designed for individuals, families, and professionals. Whether you need routine care or a complete smile transformation, our experienced dental team is here to support your health at every stage of life.",
        bullets: [
          "Qualified, patient-centred dental professionals",
          "Modern equipment & hygienic environment",
          "Integrated with your overall wellness plan",
          "Transparent pricing & flexible membership options",
          "Convenient booking & friendly support",
        ],
      },
      {
        title: "Pricing Notes",
        bullets: [
          "All fees are subject to clinical assessment",
          "Payment plans available for advanced procedures",
          "Members enjoy discounted rates under Dental Care Membership Packages",
        ],
      },
    ],
  },
  {
    id: "elite",
    title: "Elite Sport Care",
    tagline: "Peak Performance. No Limits.",
    description:
      "Achieve peak performance with Elite Sport Care, designed for athletes and serious fitness enthusiasts. We combine sports science, performance technology, sports medicine support, and expert coaching to help you train smarter, reduce injury risk, and compete with confidence.",
    image: require("../../assets/images/services/elite.jpg"),
    highlights: ["Sports scientists", "Elite coaches", "Physiotherapy", "Recovery specialists"],
    plans: [
      {
        id: "elite-basic",
        name: "ELITE BASIC",
        price: "₦55,000",
        period: "/ Month",
        description: "Foundational performance support for emerging athletes.",
        features: [
          "Athlete Intake + Goal Mapping (Month 1)",
          "Movement and Injury-Risk Screen (Quarterly)",
          "Performance Testing (1 per Quarter)",
          "2 x 1:1 Coaching Sessions per month",
          "1 x Physio Treatment per month",
          "Personalised Training Plan",
          "10% discount on add-ons",
        ],
      },
      {
        id: "elite-premium",
        name: "ELITE PREMIUM",
        price: "₦110,000",
        period: "/ Month",
        description: "Comprehensive performance package.",
        features: [
          "Movement and Injury-Risk Screen (Bi-monthly)",
          "Performance Testing (1 per Month)",
          "4 x 1:1 Coaching Sessions per month",
          "4 x Group Performance Sessions per month",
          "2 x Physio Treatment per month",
          "Detailed Training Plan",
          "15% discount on add-ons",
        ],
      },
      {
        id: "elite-elite",
        name: "ELITE ELITE",
        price: "₦195,000",
        period: "/ Month",
        description: "Maximum performance support for serious athletes.",
        features: [
          "Movement and Injury-Risk Screen (Monthly)",
          "Performance Testing (2 per Month)",
          "8 x 1:1 Coaching Sessions per month",
          "8 x Group Performance Sessions per month",
          "4 x Physio Treatment per month",
          "High-performance periodisation plan",
          "20% discount on add-ons",
        ],
      },
    ],
    priceList: [
      {
        title: "Assessments & Testing",
        items: [
          {
            name: "Athlete Intake + Goal Mapping",
            duration: "45–60 mins",
            price: "₦20,000",
          },
          {
            name: "Movement & Injury-Risk Screen",
            price: "₦30,000",
          },
          {
            name: "Body Composition Scan",
            price: "₦15,000",
          },
          {
            name: "Speed Test (timing + report)",
            price: "₦25,000",
          },
          {
            name: "Agility / Change-of-Direction Test",
            price: "₦25,000",
          },
          {
            name: "Strength & Power Profile (jump tests/field profile)",
            price: "₦35,000",
          },
          {
            name: "Endurance Field Test + HR Zones",
            price: "₦25,000",
          },
          {
            name: "Full Performance Baseline Pack",
            description:
              "Intake + movement screen + body comp + speed/agility + strength/power + report",
            price: "₦95,000",
          },
        ],
      },
      {
        title: "Training & Coaching",
        items: [
          {
            name: "1:1 Elite Coaching",
            duration: "60 mins",
            price: "₦25,000",
          },
          {
            name: "1:1 Elite Coaching",
            duration: "90 mins",
            price: "₦35,000",
          },
          {
            name: "Small Group Performance Training",
            description: "Per person",
            price: "₦12,000/session",
          },
          {
            name: "Monthly Remote Coaching",
            description: "Program + tracking + weekly check-in",
            price: "₦60,000",
          },
          {
            name: "Competition Prep Session",
            description: "Race/game readiness + warm-up plan",
            price: "₦30,000",
          },
        ],
      },
      {
        title: "Sports Medicine & Physiotherapy",
        items: [
          {
            name: "Physio Assessment",
            duration: "45–60 mins",
            price: "₦25,000",
          },
          {
            name: "Physio Treatment Session",
            price: "₦30,000",
          },
          {
            name: "Return-to-Play Testing Session",
            price: "₦40,000",
          },
          {
            name: "Sports Doctor Consult (Online)",
            price: "₦35,000",
          },
          {
            name: "Sports Doctor Consult (On-site)",
            price: "₦50,000",
          },
        ],
      },
      {
        title: "Recovery",
        items: [
          {
            name: "Sports Massage",
            duration: "45 mins",
            price: "₦20,000",
          },
          {
            name: "Sports Massage",
            duration: "60 mins",
            price: "₦25,000",
          },
          {
            name: "Assisted Stretch / Mobility",
            duration: "30 mins",
            price: "₦15,000",
          },
          {
            name: "Recovery Boots / Compression",
            duration: "20–30 mins",
            price: "₦10,000",
          },
          {
            name: "Recovery Combo (boots + stretch)",
            duration: "45 mins",
            price: "₦20,000",
          },
        ],
      },
    ],
    info: [
      {
        title: "Who It's For",
        bullets: [
          "Professional & semi-professional athletes",
          "Competitive amateurs (running, football, basketball, combat sports, CrossFit, etc.)",
          "Fitness enthusiasts pursuing measurable performance gains",
        ],
      },
      {
        title: "A) Athlete Screening & Performance Testing",
        content: "Establish your baseline, identify risk factors, set targets, and track progress.",
        bullets: [
          "Athlete Intake + Goal Mapping (training history, competition calendar, lifestyle)",
          "Movement & Injury-Risk Screen (mobility, stability, asymmetry checks)",
          "Strength/Power Testing (e.g., jump tests, force profiling)",
          "Speed & Agility Testing (timing gates/sprint splits / COD tests)",
          "Endurance Metrics (field tests + HR zones; lab options where available)",
          "Body Composition (InBody or equivalent)",
          "Performance Report (action plan + training focus areas)",
        ],
      },
      {
        title: "B) Elite Performance Training & Coaching",
        content:
          "Improve strength, speed, agility, power, conditioning, and sport-specific performance.",
        bullets: [
          "1:1 Coaching (highly individualised)",
          "Small Group Performance Training (2–6 athletes)",
          "Sport-Specific Blocks (pre-season, in-season, peaking, return-to-play)",
          "Remote Coaching (program + tracking + check-ins)",
          "Competition Prep (taper, readiness, warm-up protocols, travel plan)",
        ],
      },
      {
        title: "C) Sports Medicine, Physiotherapy & Injury Prevention",
        content: "Keep you available for training and competition.",
        bullets: [
          "Physio Assessment & Treatment",
          "Injury Prevention Programs (prehab, joint stability, mobility protocols)",
          "Return-to-Play Planning (graded progression + testing clearance)",
          "Sports Doctor Review (by appointment)",
        ],
      },
      {
        title: "D) Recovery & Regeneration",
        content: "Reduce fatigue, improve recovery quality, and support training load.",
        bullets: [
          "Sports Massage",
          "Assisted Stretch / Mobility",
          "Compression/Boot Therapy",
          "Cold/Heat Recovery Protocols (as available)",
          "Recovery Programming (sleep, hydration, nutrition basics)",
        ],
      },
      {
        title: "E) Performance Analytics & Athlete Monitoring",
        content: "Measure what matters and adapt your plan fast.",
        bullets: [
          "Load monitoring (RPE, session load, readiness checks)",
          "HR/HRV readiness tracking (device-enabled if athlete has one)",
          "Monthly performance dashboards",
          "Technique reviews (video-assisted where appropriate)",
        ],
      },
      {
        title: "Multi-month Savings",
        bullets: ["Quarterly: 5% off", "Bi-annual: 8% off", "Annual: 12% off"],
      },
      {
        title: "Team / Club Packages",
        content:
          "Great for football academies, basketball teams, track clubs, and corporate teams.",
        bullets: [
          "Team Baseline Day (up to 15 athletes): ₦450,000",
          "Monthly Team Performance Support (10–20 athletes): from ₦900,000/month",
        ],
      },
      {
        title: "Client Journey",
        content:
          "1. Baseline Assessment → 2. Personalized Plan → 3. Training + Recovery + Physio → 4. Monthly Testing & Review → 5. Competition Readiness",
      },
    ],
  },
  {
    id: "rehab",
    title: "Rehabilitative Care",
    tagline: "Recover Stronger.",
    description:
      "Recover stronger with our specialised Rehabilitative Care. Our physical therapists and rehab specialists provide personalised programs to help you heal from injuries, manage chronic conditions, or regain peak mobility.",
    image: require("../../assets/images/services/rehab.jpg"),
    highlights: [
      "Customised Therapy Plans",
      "Expert Techniques",
      "Integrated Approach",
      "Supportive Environment",
    ],
    plans: [
      {
        id: "rehab-basic",
        name: "BASIC REHAB",
        price: "₦380,000",
        period: "/ 1 Month",
        description: "Essential rehabilitation support.",
        features: [
          "Initial assessment and personalised therapy plan",
          "2 rehab sessions per week",
          "Access to group rehab classes",
        ],
      },
      {
        id: "rehab-premium",
        name: "PREMIUM REHAB",
        price: "₦420,000",
        period: "/ 2 Months",
        description: "Enhanced recovery with progress tracking.",
        features: [
          "All Basic features",
          "3 rehab sessions per week",
          "Progress tracking and weekly review with therapist",
          "Access to rehabilitation resources and home exercise plan",
        ],
      },
      {
        id: "rehab-elite",
        name: "ELITE REHAB",
        price: "₦540,000",
        period: "/ 3 Months",
        description: "Comprehensive daily rehabilitation.",
        features: [
          "All Premium features",
          "Daily therapy sessions (6 per week)",
          "One-on-one coaching with a senior rehab specialist",
          "Priority booking and ongoing lifestyle support",
        ],
      },
    ],
    priceList: [],
    info: [
      {
        title: "Why Choose Rehabilitative Care?",
        content:
          "We integrate rehabilitation with fitness training so you regain strength, flexibility, and confidence while preventing future problems.",
        bullets: [
          "Customised Therapy Plans: Tailored programs for injury recovery, post-surgery rehab, chronic pain management, and mobility improvement",
          "Expert Techniques: Evidence-based methods to restore strength, flexibility, balance, and function",
          "Integrated Approach: Collaboration with our trainers to transition smoothly back to full activity, blending rehab with overall wellness",
          "Supportive Environment: Encouragement and guidance every step of the way, ensuring your recovery journey is empowering and motivating",
        ],
      },
      {
        title: "Additional Benefits Across Packages",
        bullets: [
          "Integrated guidance with fitness and lifestyle coaching",
          "Personalised mobility and recovery exercises",
          "Access to supportive community sessions and wellness events",
        ],
      },
      {
        title: "How to Get Started",
        bullets: [
          "1. Book a Consultation: Schedule your initial assessment online or via WhatsApp",
          "2. Choose Your Package: Select Basic, Premium, or Elite based on your recovery goals",
          "3. Begin Your Journey: Our specialists guide you step by step toward strength, mobility, and confidence",
        ],
      },
    ],
  },
  {
    id: "nutrition",
    title: "Nutritional Care Services",
    tagline: "Nourish Your Body. Fuel Your Life.",
    description:
      "At takehealth Global Ltd, Nutritional Care is more than food plans; it's a lifestyle strategy. We believe nutrition is the foundation that connects movement, recovery, mental clarity, and long-term health.",
    image: require("../../assets/images/services/nutrition.jpg"),
    highlights: [
      "Personalized Meal Plans",
      "Weight Management",
      "Sports Nutrition",
      "Therapeutic Nutrition",
    ],
    plans: [
      {
        id: "nutr-basic",
        name: "FIT START BUNDLE",
        price: "From ₦50,000",
        description: "Ideal for beginners starting their wellness journey.",
        features: [
          "Regular: 1 month gym + 1 nutrition session - ₦50,000",
          "Premium: 2 months gym + 2 nutrition sessions - ₦100,000",
          "Classic: 3 months gym + 3 nutrition sessions - ₦150,000",
        ],
      },
      {
        id: "nutr-premium",
        name: "HEALTH BOOST BUNDLE",
        price: "From ₦120,000",
        description: "For consistency, accountability, and steady progress.",
        features: [
          "Regular: 1 month gym + weekly nutrition check-ins - ₦120,000",
          "Premium: 2 months gym + weekly nutrition check-ins - ₦150,000",
          "Classic: 3 months gym + weekly nutrition check-ins - ₦180,000",
        ],
      },
      {
        id: "nutr-elite",
        name: "NEW YOU BUNDLE",
        price: "From ₦150,000",
        description: "Total lifestyle reset with personalised nutrition support.",
        features: [
          "Regular: 1 month gym + personalised meal plan + weekly check-ins - ₦150,000",
          "Premium: 2 months gym + personalised meal plan + weekly check-ins - ₦180,000",
          "Classic: 3 months gym + personalised meal plan + weekly check-ins - ₦200,000",
        ],
      },
    ],
    priceList: [],
    info: [
      {
        title: "Preventive Nutritional Care",
        content:
          "Stay ahead of health challenges with proactive, evidence-informed nutrition support.",
        bullets: [
          "Nutrition Workshops: Practical education on healthy eating for disease prevention and long-term vitality",
          "Dietary Assessments: Identify nutritional risk factors linked to high blood pressure, diabetes, and metabolic issues",
          "Basic Health Screenings: BMI, blood pressure, and lifestyle risk profiling",
          "Fitness-Integrated Wellness Sessions: Nutrition support aligned with group fitness programs",
        ],
      },
      {
        title: "Promotive Nutritional Services",
        content: "Optimise your body for performance, energy, and everyday excellence.",
        bullets: [
          "Personalised Meal Plans: Tailored to your fitness goals, work schedule, and lifestyle",
          "Weight Management Programs: Healthy, realistic weight loss or weight gain strategies",
          "Sports Nutrition Counselling: Fueling plans for athletes and active individuals",
          "Mindful Eating Workshops: Build a healthy relationship with food and eating",
          "Nutritional Healing Challenge: 30-Day Nutritional Healing Program – 'Food as Medicine. Healing from Within.'",
        ],
      },
      {
        title: "Curative & Therapeutic Nutrition",
        content: "Targeted nutrition support for medical and recovery needs.",
        bullets: [
          "Therapeutic Diet Plans: For conditions such as diabetes, hypertension, arthritis and metabolic disorders",
          "Medical Nutrition Therapy (MNT): Nutrition care for clinical conditions, including kidney disease",
          "Post-Workout Nutrition Guidance: Enhance recovery, muscle repair, and strength gains",
          "One-on-One Nutrition Counselling: Address specific health concerns with professional guidance",
        ],
      },
      {
        title: "Online & Virtual Nutrition Consultations",
        content: "Expert Care, Anywhere You Are",
        bullets: [
          "One-on-one nutrition sessions via Zoom or WhatsApp",
          "Ideal for busy professionals or remote clients",
          "Same quality care, flexible access",
        ],
      },
      {
        title: "How It Works",
        bullets: [
          "1. Book Online: Choose your preferred time slot",
          "2. Consultation & Assessment: In-person or virtual",
          "3. Personalised Plan: Diet plans and recommendations shared via email or WhatsApp",
          "4. Track Progress: Use our wellness app for fitness and nutrition monitoring",
          "5. Ongoing Support: Regular check-ins and plan adjustments",
        ],
      },
      {
        title: "Sports Fit Bundle",
        content:
          "Designed for athletes and high-performance individuals. Includes gym access, sports nutrition counselling, and fitness and performance tracking.",
      },
      {
        title: "Manage & Thrive Bundle",
        content:
          "Support for clients managing chronic health conditions. Includes gym access and therapeutic diet plans for medical conditions. From ₦50,000.",
      },
      {
        title: "Group & Family Deals",
        content:
          "Wellness is better together. Special discounts for friends, families, and group sign-ups. Ideal for accountability and shared lifestyle change.",
      },
    ],
  },
  {
    id: "counselling",
    warning:
      "Counselling supports wellbeing but is not an emergency service. If you or someone is in immediate danger, seek urgent help immediately (go to the nearest emergency facility or call your local emergency services).",
    title: "Counselling Services",
    tagline: "Your Mental Health Matters.",
    description:
      "Our Counselling services provide a confidential, caring space to work through stress, anxiety, relationship challenges, grief, burnout, and life transitions, guided by compassionate professionals using evidence-based approaches.",
    image: require("../../assets/images/services/counselling.jpg"),
    highlights: ["Individual Therapy", "Group Sessions", "Wellness Coaching", "Online Sessions"],
    plans: [
      {
        id: "counsel-basic",
        name: "BASIC",
        price: "₦75,000",
        period: "/ Month",
        description: "Best for maintenance and mild to moderate stress support.",
        features: [
          "1x Intake/Review session (Month 1 only)",
          "2x 1:1 therapy sessions (50 mins)",
          "1x group session (any available group)",
          "1x mindfulness mini-session (20-30 mins)",
          "10% discount on extra sessions",
        ],
      },
      {
        id: "counsel-premium",
        name: "PREMIUM",
        price: "₦150,000",
        period: "/ Month",
        description: "Best for active goals, anxiety/stress management, and consistent coaching.",
        features: [
          "1x intake/review (Month 1) + monthly progress review",
          "4x 1:1 therapy sessions",
          "2x group sessions",
          "2x mindfulness/coaching sessions",
          "Between-session support (business hours) via check-in messages",
          "15% discount on add-ons",
        ],
      },
      {
        id: "counsel-elite",
        name: "ELITE",
        price: "₦295,000",
        period: "/ Month",
        description:
          "Best for high-pressure professionals, athletes, founders, or complex life transitions.",
        features: [
          "1x intake + monthly structured care plan",
          "8x 1:1 therapy sessions",
          "4x group sessions",
          "4x mindfulness/coaching sessions",
          "Priority booking + faster rescheduling options",
          "20% discount on add-ons",
          "Quarterly wellbeing review report",
        ],
      },
    ],
    priceList: [
      {
        title: "Intake & Planning",
        items: [
          {
            name: "Initial Psychological Intake",
            description: "History, goals, care plan, referral guidance if needed",
            duration: "60 mins",
            price: "₦30,000",
          },
          {
            name: "Follow-up Therapy Session",
            duration: "50 mins",
            price: "₦30,000",
          },
          {
            name: "Extended Therapy Session",
            duration: "80 mins",
            price: "₦40,000",
          },
        ],
      },
      {
        title: "Specialised 1:1 Therapy Tracks (50 mins each)",
        items: [
          {
            name: "Stress & Anxiety Management (CBT skills)",
            price: "₦30,000",
          },
          {
            name: "Depression Support & Motivation Coaching",
            price: "₦30,000",
          },
          {
            name: "Trauma-Informed Counselling",
            price: "₦35,000",
          },
          {
            name: "Grief & Loss Counselling",
            price: "₦30,000",
          },
          {
            name: "Life Transitions (career, relocation, motherhood/fatherhood)",
            price: "₦30,000",
          },
          {
            name: "Faith-Based Counselling (optional prayer/scripture integration)",
            price: "₦30,000",
          },
        ],
      },
      {
        title: "Relationship & Family",
        items: [
          {
            name: "Couples/Marriage Counselling",
            duration: "60 mins",
            price: "₦50,000",
          },
          {
            name: "Family Therapy",
            duration: "75 mins",
            price: "₦50,000",
          },
          {
            name: "Pre-marital Counselling Programme",
            description: "4 sessions",
            price: "₦150,000",
          },
        ],
      },
      {
        title: "Group Therapy & Support Circles (per person)",
        items: [
          {
            name: "Stress Reset Group (weekly)",
            price: "₦15,000/session",
          },
          {
            name: "Grief Support Circle",
            price: "₦15,000/session",
          },
          {
            name: "Mindfulness & Emotional Regulation Group",
            price: "₦15,000/session",
          },
        ],
      },
      {
        title: "Wellness Coaching & Mindfulness",
        items: [
          {
            name: "Wellness Coaching",
            description: "Habits, routines, accountability, motivation, productivity",
            duration: "50 mins",
            price: "₦30,000",
          },
          {
            name: "Mindfulness Coaching",
            duration: "30 mins",
            price: "₦15,000",
          },
          {
            name: "Breathing & Grounding Skills Session",
            duration: "20 mins",
            price: "₦10,000",
          },
        ],
      },
      {
        title: "Mental Health Check-ups & Screening",
        items: [
          {
            name: "Stress/Burnout Screening + Brief Report",
            price: "₦25,000",
          },
          {
            name: "Sleep & Fatigue Review + Plan",
            price: "₦125,000",
          },
          {
            name: "Goal & Values Mapping (clarity session)",
            price: "₦25,000",
          },
        ],
      },
      {
        title: "Session Bundles (Save More)",
        items: [
          {
            name: "4 Therapy Sessions (50 mins)",
            price: "₦92,000",
          },
          {
            name: "8 Therapy Sessions",
            price: "₦176,000",
          },
          {
            name: "12 Therapy Sessions",
            price: "₦252,000",
          },
          {
            name: "Couples Bundle (4 sessions)",
            price: "₦148,000",
          },
        ],
      },
    ],
    info: [
      {
        title: "Who This Is For",
        bullets: [
          "Adults, adolescents, couples, families",
          "Professionals managing stress, burnout, or work-life pressure",
          "Clients seeking faith-based counselling that integrates psychotherapy with spiritual beliefs, scripture, and prayer (optional)",
        ],
      },
      {
        title: "Member Add-Ons (Top-ups)",
        bullets: [
          "Extra 1:1 Therapy (50 mins): ₦23,000 / ₦21,000 / ₦19,000 (Basic/Premium/Elite)",
          "Extra Couples Session (60 mins): ₦38,000 / ₦35,000 / ₦32,000",
          "Extra Group Session: ₦9,000 / ₦8,500 / ₦8,000",
        ],
      },
      {
        title: "Online Counselling & Logistics",
        bullets: [
          "Virtual sessions available via Zoom/WhatsApp/takehealth Wellness App",
          "Clients book time slots online",
          "Payment via transfer/bank payment",
          "Session summaries/resources shared via email/WhatsApp",
        ],
      },
    ],
  },
  {
    id: "health360",
    title: "Health360+ Program",
    tagline: "Where Fitness Meets Function and Feelings",
    description:
      "Our signature Health360+ Program combines all our services into a single, adaptive plan tailored to your goals. Designed for busy professionals, post-op clients, athletes, and anyone seeking true balance.",
    image: require("../../assets/images/services/health360.jpg"),
    highlights: [
      "Monthly Assessments",
      "Customised Plans",
      "Mental Health Check-ins",
      "Nutrition Guidance",
    ],
    plans: [
      {
        id: "health-basic",
        name: "HEALTH360+ BASIC",
        price: "₦260,000",
        period: "/ Month",
        description:
          "Best for busy professionals, wellness starters, weight loss + stress control.",
        features: [
          "Gym (Premium): coaching + progress check-ins",
          "Nutrition (Health Boost style): weekly nutrition check-ins",
          "Mental wellness (Counselling Basic): 2x 1:1 therapy",
          "Recovery (Spa Basic): 2x massages",
          "Monthly Health360+ review",
          "Community access",
        ],
      },
      {
        id: "health-premium",
        name: "HEALTH360+ PREMIUM",
        price: "₦470,000",
        period: "/ Month",
        description: "Best for transformation goals, high-pressure lifestyles, consistent results.",
        features: [
          "Gym (Elite): comprehensive fitness testing + tracking",
          "Nutrition (New You style): personalised meal plan + weekly check-ins",
          "Mental wellness (Counselling Premium): 4x 1:1 therapy",
          "Recovery (Spa Premium): 4x massage sessions + 1x body scrub",
          "Skin (Basic Glow): 1 professional facial/month",
          "Community access",
        ],
      },
      {
        id: "health-elite",
        name: "HEALTH360+ ELITE",
        price: "₦795,000",
        period: "/ Month",
        description: "Best for executives, athletes, post-op clients wanting full integration.",
        features: [
          "Gym (Elite): testing + performance tracking + goal reviews",
          "Nutrition (New You + clinical flexibility): meal plan + therapeutic diets",
          "Mental wellness (Counselling Elite): 8x 1:1 therapy",
          "Recovery (Spa Elite): weekly massage + 2 spa treatments",
          "Skin (Elite Luminance): advanced corrective care",
          "Community access",
        ],
      },
    ],
    priceList: [],
    info: [
      {
        title: "What's Included",
        content: "Health360+ is your all-in-one, adaptive wellness plan.",
        bullets: [
          "Monthly Body Assessments & Progress Reviews",
          "Customized Fitness + Therapy Plans",
          "Mental Health Check-ins",
          "Nutrition Guidance",
          "Exclusive Community Events",
        ],
      },
      {
        title: "Optional Track Add-ons",
        bullets: [
          "Athlete / Performance Track (Elite Sport Care): Basic ₦55,000 | Premium ₦110,000 | Elite ₦195,000 per month",
          "Post-op / Rehab Track (Rehabilitative Care): Basic ₦380,000 (1 month) | Premium ₦420,000 (2 months) | Elite ₦540,000 (3 months)",
          "Dental Care Add-on (Annual): Basic ₦120,000/year | Premium ₦250,000/year | Elite ₦600,000/year",
        ],
      },
      {
        title: "Multi-month Savings",
        bullets: [
          "Basic (₦260k/month): Quarterly ₦741,000 | 6 months ₦1,435,200 | Annual ₦2,745,600",
          "Premium (₦470k/month): Quarterly ₦1,339,500 | 6 months ₦2,594,400 | Annual ₦4,963,200",
          "Elite (₦795k/month): Quarterly ₦2,265,750 | 6 months ₦4,388,400 | Annual ₦8,395,200",
        ],
      },
      {
        title: "Pricing Disclaimer",
        content:
          "All prices listed are indicative and subject to professional assessment. Final plans and fees may vary based on individual condition, treatment goals, and clinical recommendations. Prices are subject to changes without prior notice. A consultation is required before the commencement of advanced or corrective therapy.",
      },
    ],
  },
  {
    id: "corporate",
    title: "Corporate / Enterprise Plan",
    tagline: "Comprehensive Wellness Solutions for Your Organization",
    description:
      "Takehealth Corporate/Enterprise Plan provides tailored wellness programs for organizations. We help businesses invest in their most valuable asset - their people. Our corporate solutions include fitness facilities, health screenings, nutrition workshops, mental wellness programs, and dedicated support staff.",
    image: require("../../assets/images/services/corporate.jpg"),
    highlights: [
      "Dedicated Account Manager",
      "Customized Wellness Programs",
      "Regular Health Assessments",
      "Staff Training Sessions",
      "On-site Facilities",
      "24/7 Support",
    ],
    plans: [
      {
        id: "corp-starter",
        name: "CORPORATE STARTER (20 STAFF)",
        price: "₦500,000",
        period: "/ Month",
        description:
          "Perfect for small teams starting their wellness journey. Ideal for organizations with 20 employees.",
        features: [
          "Wellness program for 20 staff members",
          "Weekly fitness sessions (group)",
          "Monthly health screenings",
          "Nutrition workshops (quarterly)",
          "Mental wellness awareness",
          "Dedicated account manager",
          "Monthly progress reports",
        ],
      },
      {
        id: "corp-growth",
        name: "CORPORATE GROWTH (50 STAFF)",
        price: "₦1,200,000",
        period: "/ Month",
        description:
          "Expanded wellness solution for growing companies. Perfect for organizations with up to 50 employees.",
        features: [
          "Wellness program for 50 staff members",
          "On-site gym access",
          "Monthly individual health assessments",
          "Monthly nutrition workshops",
          "Mental wellness program (group sessions)",
          "Stress management workshops",
          "Bi-weekly progress reviews",
          "Priority booking for services",
        ],
      },
      {
        id: "corp-enterprise",
        name: "ENTERPRISE (100+ STAFF)",
        price: "₦2,000,000",
        period: "/ Month",
        description:
          "Full enterprise wellness solution for large organizations. Comprehensive coverage for 100+ employees.",
        features: [
          "Wellness program for 100+ staff members",
          "Dedicated on-site fitness facilities",
          "Full-time wellness coordinator",
          "Comprehensive health assessments (monthly)",
          "Personalized nutrition plans",
          "Full mental wellness program",
          "24/7 priority support",
          "Customized corporate wellness events",
          "Quarterly executive health summaries",
          "Family add-on packages available",
        ],
      },
    ],
    priceList: [],
    info: [],
  },
];

let products = PRODUCTS;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useProducts = () => useSyncExternalStore(subscribe, () => products);

/** Replaces titles, plans and prices with the server's. False when the answer makes no sense. */
export function applyCatalog(live: LiveService[]): boolean {
  if (!Array.isArray(live) || !live.length || !live.every((s) => s.plans?.length)) return false;
  products = live.map((s): Product => {
    const builtIn = PRODUCTS.find((p) => p.id === s.id);
    return {
      priceList: [],
      info: [],
      ...builtIn,
      id: s.id,
      title: s.title,
      tagline: s.tagline,
      description: s.description,
      highlights: s.highlights,
      image: builtIn?.image ?? { uri: s.image },
      plans: s.plans.map((p) => ({
        id: `${s.id}-${p.planId}`,
        name: p.name,
        price: p.priceText,
        ...(p.billingText ? { period: `/ ${p.billingText}` } : {}),
        description: p.description,
        features: p.options.length
          ? p.options.map((o) => `${o.name}: ${o.includes} - ${o.priceText}`)
          : p.features,
        live: { planId: p.planId, options: p.options },
      })),
    };
  });
  listeners.forEach((l) => l());
  return true;
}

/** Requests for a service are kept with visit requests, under this kind of place id. */
const PLACE = "service-";
export const productPlace = (p: Product) => ({ id: PLACE + p.id, name: `TakeHealth ${p.title}` });
export const getProductByPlace = (placeId: string) =>
  placeId.startsWith(PLACE) ? getProduct(placeId.slice(PLACE.length)) : undefined;

export const priceText = ({ price, period }: { price: string; period?: string }) =>
  [price, period].filter(Boolean).join(" ");

/** "From ₦20,000", using the cheapest plan. */
export function startingPrice(p: Product): string {
  const prices = p.plans.map((plan) => Number(plan.price.replace(/\D/g, "")));
  return `From ₦${String(Math.min(...prices)).replace(/\B(?=(\d{3})+$)/g, ",")}`;
}

/** Matches the service itself or anything it offers. */
export function searchProducts(query: string): Product[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    const text = [
      p.title,
      p.tagline,
      ...p.highlights,
      ...p.plans.map((plan) => plan.name),
      ...p.priceList.flatMap((g) => [g.title, ...g.items.map((i) => i.name)]),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export const getProduct = (id: string) => products.find((p) => p.id === id);

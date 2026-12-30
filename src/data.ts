
export type Game = {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  description: string;
  packages: {
    id: string;
    label: string;
    price: number;
    note?: string;
  }[];
};

// 20% markup: base price × 1.20, rounded up.
const withProfit = (basePrice: number) => Math.ceil(basePrice * 1.2);

export const games: Game[] = [
  {
    id: "mlbb",
    name: "Mobile Legends",
    category: "MOBA",
    icon: "⚔️",
    color: "from-blue-500/30 to-indigo-500/10",
    description: "Diamonds & membership",
    packages: [
      { id: "ml100", label: "100+10 Diamonds", price: withProfit(203) },
      { id: "ml140", label: "140 Diamonds", price: withProfit(305) },
      { id: "ml150fd", label: "150 First Double Diamonds", price: withProfit(349) },
      { id: "ml165", label: "165 Diamonds", price: withProfit(371) },
      { id: "ml156", label: "156+16 Diamonds", price: withProfit(380) },
      { id: "ml182", label: "182 Diamonds", price: withProfit(412) },
      { id: "ml190", label: "190 Diamonds", price: withProfit(440) },
      { id: "ml210", label: "210 Diamonds", price: withProfit(455) },
      { id: "ml220", label: "220 Diamonds", price: withProfit(503) },
      { id: "ml203", label: "203+20 Diamonds", price: withProfit(480) },
      { id: "ml234", label: "234+23 Diamonds", price: withProfit(534) },
      { id: "ml250fd", label: "250 First Double Diamonds", price: withProfit(536) },
      { id: "ml275", label: "275 Diamonds", price: withProfit(595) },
      { id: "ml302", label: "302+33 Diamonds", price: withProfit(580) },
      { id: "ml343", label: "343 Diamonds", price: withProfit(668) },
      { id: "ml344", label: "344 Diamonds", price: withProfit(685) },
      { id: "ml392", label: "392 Diamonds", price: withProfit(700) },
      { id: "ml429", label: "429 Diamonds", price: withProfit(836) },
      { id: "ml430", label: "430 Diamonds", price: withProfit(853) },
      { id: "ml448", label: "448 Diamonds", price: withProfit(835) },
      { id: "ml514", label: "514 Diamonds", price: withProfit(996) },
      { id: "ml516", label: "516 Diamonds", price: withProfit(1022) },
      { id: "ml500fd", label: "500 First Double Diamonds", price: withProfit(1078) },
      { id: "ml565", label: "565 Diamonds", price: withProfit(1110) },
      { id: "ml600", label: "600 Diamonds", price: withProfit(1190) },
      { id: "ml602", label: "602 Diamonds", price: withProfit(1192) },
      { id: "ml626", label: "626 Diamonds", price: withProfit(1180) },
      { id: "ml682", label: "682 Diamonds", price: withProfit(1250) },
      { id: "ml625", label: "625+81 Diamonds", price: withProfit(1426) },
      { id: "ml710", label: "710 Diamonds", price: withProfit(1504) },
      { id: "ml792", label: "792 Diamonds", price: withProfit(1565) },
      { id: "ml878", label: "878 Diamonds", price: withProfit(1692) },
      { id: "ml963", label: "963 Diamonds", price: withProfit(1862) },
      { id: "ml964", label: "964 Diamonds", price: withProfit(1916) },
      { id: "ml1050", label: "1050 Diamonds", price: withProfit(2002) },
      { id: "ml1060", label: "1060 Diamonds", price: withProfit(2023) },
      { id: "ml1136", label: "1136 Diamonds", price: withProfit(2056) },
      { id: "ml1163", label: "1163 Diamonds", price: withProfit(2000) },
      { id: "ml1222", label: "1222 Diamonds", price: withProfit(2454) },

      { id: "mlweekly1", label: "Weekly Pass ×1", price: withProfit(167) },
      { id: "mlweekly2", label: "Weekly Pass ×2", price: withProfit(331) },
      { id: "mlweekly3", label: "Weekly Pass ×3", price: withProfit(497) },
      { id: "mlweekly4", label: "Weekly Pass ×4", price: withProfit(662) },
      { id: "mlweekly5", label: "Weekly Pass ×5", price: withProfit(828) },
      { id: "mlweekly6", label: "Weekly Pass ×6", price: withProfit(993) },
      { id: "mlweekly7", label: "Weekly Pass ×7", price: withProfit(1159) },
      { id: "mlweekly8", label: "Weekly Pass ×8", price: withProfit(1324) },
      { id: "mlweekly9", label: "Weekly Pass ×9", price: withProfit(1490) },
      { id: "mlweekly10", label: "Weekly Pass ×10", price: withProfit(1655) }
    ]
  },

  {
    id: "freefire",
    name: "Free Fire",
    category: "Battle Royale",
    icon: "🔥",
    color: "from-orange-500/30 to-rose-500/10",
    description: "Diamonds & memberships",
    packages: [
      { id: "ff110", label: "110 Diamonds", price: withProfit(106), note: "16% discount" },
      { id: "ff341", label: "341 Diamonds", price: withProfit(321), note: "16% discount" },
      { id: "ff572", label: "572 Diamonds", price: withProfit(520), note: "16% discount" },
      { id: "ff1166", label: "1166 Diamonds", price: withProfit(1044), note: "16% discount" },
      { id: "ff2398", label: "2398 Diamonds", price: withProfit(2087), note: "16% discount" },
      { id: "ff6160", label: "6160 Diamonds", price: withProfit(5287), note: "16% discount" },
      { id: "ffmonthly", label: "Monthly Membership", price: withProfit(750), note: "16% discount" },
      { id: "ffweekly", label: "Weekly Membership", price: withProfit(208), note: "16% discount" },
      { id: "ffweeklylite", label: "Weekly Lite", price: withProfit(50), note: "16% discount" }
    ]
  },

  {
    id: "pubg",
    name: "BGMI",
    category: "Battle Royale",
    icon: "🎯",
    color: "from-amber-500/30 to-yellow-500/10",
    description: "Unknown Cash (UC)",
    packages: [
      { id: "bg60", label: "60 UC", price: withProfit(97) },
      { id: "bg325", label: "325 UC", price: withProfit(494) },
      { id: "bg660", label: "660 UC", price: withProfit(975) },
      { id: "bg900", label: "800 UC + 100 Bonus UC", price: withProfit(1300) },
      { id: "bg1800", label: "1800 UC", price: withProfit(2470) }
    ]
  },

  {
    id: "coc",
    name: "Clash of Clans",
    category: "Strategy",
    icon: "🏰",
    color: "from-emerald-500/30 to-teal-500/10",
    description: "Gems & Gold Pass",
    packages: [
      { id: "coc80", label: "80 Gems", price: withProfit(89) },
      { id: "coc500", label: "500 Gems", price: withProfit(399) },
      { id: "coc1200", label: "1200 Gems", price: withProfit(799) },
      { id: "cocgold", label: "Gold Pass", price: withProfit(599) }
    ]
  }
];

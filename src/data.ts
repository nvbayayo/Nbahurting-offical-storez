export type Game = { id: string; name: string; category: string; icon: string; color: string; description: string; packages: { id: string; label: string; price: number; note?: string }[] };
export const games: Game[] = [
  { id: "mlbb", name: "Mobile Legends", category: "MOBA", icon: "⚔️", color: "from-blue-500/30 to-indigo-500/10", description: "Diamonds & membership", packages: [
    { id: "ml86", label: "86 Diamonds", price: 99 }, { id: "ml172", label: "172 Diamonds", price: 195 },
    { id: "ml257", label: "257 Diamonds", price: 289 }, { id: "ml344", label: "344 Diamonds", price: 385 },
    { id: "mlweekly", label: "Weekly Pass", price: 179 }, { id: "mltwilight", label: "Twilight Pass", price: 799 }
  ]},
  { id: "freefire", name: "Free Fire", category: "Battle Royale", icon: "🔥", color: "from-orange-500/30 to-rose-500/10", description: "Diamonds top-up", packages: [
    { id: "ff100", label: "100 Diamonds", price: 85 }, { id: "ff310", label: "310 Diamonds", price: 240 },
    { id: "ff520", label: "520 Diamonds", price: 395 }, { id: "ff1060", label: "1060 Diamonds", price: 790 }
  ]},
  { id: "pubg", name: "BGMI", category: "Battle Royale", icon: "🎯", color: "from-amber-500/30 to-yellow-500/10", description: "Unknown Cash (UC)", packages: [
    { id: "bg60", label: "60 UC", price: 89 }, { id: "bg325", label: "325 UC", price: 399 },
    { id: "bg660", label: "660 UC", price: 799 }, { id: "bg1800", label: "1800 UC", price: 1999 }
  ]},
  { id: "coc", name: "Clash of Clans", category: "Strategy", icon: "🏰", color: "from-emerald-500/30 to-teal-500/10", description: "Gems & Gold Pass", packages: [
    { id: "coc80", label: "80 Gems", price: 89 }, { id: "coc500", label: "500 Gems", price: 399 },
    { id: "coc1200", label: "1200 Gems", price: 799 }, { id: "cocgold", label: "Gold Pass", price: 599 }
  ]}
];

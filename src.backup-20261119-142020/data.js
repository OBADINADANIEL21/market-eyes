// MARKET EYE - Global Market Price Data
// Realistic mock prices collected from major markets across the world.

export const prices = [
  // ===== LAGOS, NIGERIA =====
  { item: "Rice (50kg)", country: "Nigeria", city: "Lagos", market: "Mile 12 Market", price: 78000, currency: "NGN", trend: "up", verifiedCount: 214 },
  { item: "Rice (50kg)", country: "Nigeria", city: "Lagos", market: "Daleko Market", price: 74500, currency: "NGN", trend: "up", verifiedCount: 187 },
  { item: "Rice (50kg)", country: "Nigeria", city: "Lagos", market: "Oyingbo Market", price: 76000, currency: "NGN", trend: "up", verifiedCount: 156 },
  { item: "Tomatoes (1kg)", country: "Nigeria", city: "Lagos", market: "Mile 12 Market", price: 1200, currency: "NGN", trend: "down", verifiedCount: 342 },
  { item: "Tomatoes (1kg)", country: "Nigeria", city: "Lagos", market: "Daleko Market", price: 1050, currency: "NGN", trend: "down", verifiedCount: 189 },
  { item: "Onions (1kg)", country: "Nigeria", city: "Lagos", market: "Mile 12 Market", price: 900, currency: "NGN", trend: "down", verifiedCount: 276 },
  { item: "Eggs (Crate of 30)", country: "Nigeria", city: "Lagos", market: "Oyingbo Market", price: 3800, currency: "NGN", trend: "up", verifiedCount: 401 },
  { item: "Eggs (Crate of 30)", country: "Nigeria", city: "Lagos", market: "Ketu Market", price: 3650, currency: "NGN", trend: "up", verifiedCount: 145 },
  { item: "Bread (Loaf)", country: "Nigeria", city: "Lagos", market: "Ojota Market", price: 1000, currency: "NGN", trend: "up", verifiedCount: 220 },
  { item: "Chicken (1kg)", country: "Nigeria", city: "Lagos", market: "Balogun Market", price: 4500, currency: "NGN", trend: "up", verifiedCount: 198 },
  { item: "Chicken (1kg)", country: "Nigeria", city: "Lagos", market: "Ketu Market", price: 4200, currency: "NGN", trend: "up", verifiedCount: 167 },

  // ===== IBADAN, NIGERIA =====
  { item: "Rice (50kg)", country: "Nigeria", city: "Ibadan", market: "Oja Oba Market", price: 70000, currency: "NGN", trend: "up", verifiedCount: 178 },
  { item: "Rice (50kg)", country: "Nigeria", city: "Ibadan", market: "Bodija Market", price: 71500, currency: "NGN", trend: "up", verifiedCount: 132 },
  { item: "Tomatoes (1kg)", country: "Nigeria", city: "Ibadan", market: "Bodija Market", price: 1000, currency: "NGN", trend: "down", verifiedCount: 211 },
  { item: "Onions (1kg)", country: "Nigeria", city: "Ibadan", market: "Oja Oba Market", price: 700, currency: "NGN", trend: "down", verifiedCount: 245 },
  { item: "Eggs (Crate of 30)", country: "Nigeria", city: "Ibadan", market: "Oje Market", price: 3400, currency: "NGN", trend: "up", verifiedCount: 154 },
  { item: "Bread (Loaf)", country: "Nigeria", city: "Ibadan", market: "Dugbe Market", price: 900, currency: "NGN", trend: "up", verifiedCount: 118 },
  { item: "Chicken (1kg)", country: "Nigeria", city: "Ibadan", market: "Bodija Market", price: 4000, currency: "NGN", trend: "up", verifiedCount: 143 },

  // ===== NAIROBI, KENYA =====
  { item: "Rice (50kg)", country: "Kenya", city: "Nairobi", market: "Marikiti Market", price: 8500, currency: "KES", trend: "up", verifiedCount: 265 },
  { item: "Rice (50kg)", country: "Kenya", city: "Nairobi", market: "City Market", price: 8900, currency: "KES", trend: "up", verifiedCount: 172 },
  { item: "Tomatoes (1kg)", country: "Kenya", city: "Nairobi", market: "Marikiti Market", price: 180, currency: "KES", trend: "down", verifiedCount: 324 },
  { item: "Tomatoes (1kg)", country: "Kenya", city: "Nairobi", market: "Gikomba Market", price: 155, currency: "KES", trend: "down", verifiedCount: 287 },
  { item: "Onions (1kg)", country: "Kenya", city: "Nairobi", market: "Marikiti Market", price: 120, currency: "KES", trend: "down", verifiedCount: 298 },
  { item: "Eggs (Crate of 30)", country: "Kenya", city: "Nairobi", market: "City Market", price: 450, currency: "KES", trend: "up", verifiedCount: 356 },
  { item: "Eggs (Crate of 30)", country: "Kenya", city: "Nairobi", market: "Gikomba Market", price: 420, currency: "KES", trend: "up", verifiedCount: 190 },
  { item: "Bread (Loaf)", country: "Kenya", city: "Nairobi", market: "City Market", price: 70, currency: "KES", trend: "up", verifiedCount: 210 },
  { item: "Chicken (1kg)", country: "Kenya", city: "Nairobi", market: "Gikomba Market", price: 600, currency: "KES", trend: "up", verifiedCount: 233 },

  // ===== MUMBAI, INDIA =====
  { item: "Rice (50kg)", country: "India", city: "Mumbai", market: "APMC Vashi Market", price: 3500, currency: "INR", trend: "down", verifiedCount: 189 },
  { item: "Rice (50kg)", country: "India", city: "Mumbai", market: "Crawford Market", price: 3750, currency: "INR", trend: "down", verifiedCount: 142 },
  { item: "Tomatoes (1kg)", country: "India", city: "Mumbai", market: "APMC Vashi Market", price: 60, currency: "INR", trend: "up", verifiedCount: 405 },
  { item: "Onions (1kg)", country: "India", city: "Mumbai", market: "APMC Vashi Market", price: 40, currency: "INR", trend: "down", verifiedCount: 378 },
  { item: "Onions (1kg)", country: "India", city: "Mumbai", market: "Crawford Market", price: 48, currency: "INR", trend: "down", verifiedCount: 156 },
  { item: "Eggs (Crate of 30)", country: "India", city: "Mumbai", market: "Crawford Market", price: 210, currency: "INR", trend: "up", verifiedCount: 267 },
  { item: "Bread (Loaf)", country: "India", city: "Mumbai", market: "Crawford Market", price: 45, currency: "INR", trend: "up", verifiedCount: 194 },
  { item: "Chicken (1kg)", country: "India", city: "Mumbai", market: "Crawford Market", price: 280, currency: "INR", trend: "up", verifiedCount: 312 },

  // ===== MANILA, PHILIPPINES =====
  { item: "Rice (50kg)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 2600, currency: "PHP", trend: "up", verifiedCount: 156 },
  { item: "Rice (50kg)", country: "Philippines", city: "Manila", market: "Divisoria Market", price: 2450, currency: "PHP", trend: "up", verifiedCount: 203 },
  { item: "Tomatoes (1kg)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 120, currency: "PHP", trend: "down", verifiedCount: 178 },
  { item: "Onions (1kg)", country: "Philippines", city: "Manila", market: "Divisoria Market", price: 140, currency: "PHP", trend: "up", verifiedCount: 231 },
  { item: "Eggs (Crate of 30)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 220, currency: "PHP", trend: "up", verifiedCount: 265 },
  { item: "Bread (Loaf)", country: "Philippines", city: "Manila", market: "Divisoria Market", price: 80, currency: "PHP", trend: "up", verifiedCount: 149 },
  { item: "Chicken (1kg)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 190, currency: "PHP", trend: "down", verifiedCount: 288 },

  // ===== NEW YORK, USA =====
  { item: "Rice (50kg)", country: "USA", city: "New York", market: "Chinatown Supermarket", price: 65, currency: "USD", trend: "up", verifiedCount: 98 },
  { item: "Rice (50kg)", country: "USA", city: "New York", market: "Essex Street Market", price: 72, currency: "USD", trend: "up", verifiedCount: 76 },
  { item: "Tomatoes (1kg)", country: "USA", city: "New York", market: "Union Square Greenmarket", price: 5, currency: "USD", trend: "down", verifiedCount: 134 },
  { item: "Onions (1kg)", country: "USA", city: "New York", market: "Essex Street Market", price: 3.5, currency: "USD", trend: "down", verifiedCount: 121 },
  { item: "Eggs (Crate of 30)", country: "USA", city: "New York", market: "Essex Street Market", price: 12, currency: "USD", trend: "up", verifiedCount: 187 },
  { item: "Bread (Loaf)", country: "USA", city: "New York", market: "Union Square Greenmarket", price: 4, currency: "USD", trend: "up", verifiedCount: 156 },
  { item: "Chicken (1kg)", country: "USA", city: "New York", market: "Chinatown Supermarket", price: 6, currency: "USD", trend: "down", verifiedCount: 143 },
];

// Fixed USD conversion rates
export const usdRates = {
  NGN: 1500,
  KES: 130,
  INR: 83,
  PHP: 58,
  USD: 1,
};

export const formatPrice = (price, currency) => {
  const symbol = { NGN: "₦", KES: "KSh", INR: "₹", PHP: "₱", USD: "$" }[currency] || "";
  const formatted = price >= 1000
    ? Math.round(price).toLocaleString("en-US")
    : price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${symbol} ${formatted}`;
};

export const toUSD = (price, currency) => {
  const rate = usdRates[currency];
  return rate ? price / rate : price;
};

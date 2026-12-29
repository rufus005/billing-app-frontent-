export interface AddressParts { area: string; pin: string; city: string; state: string }
// Keep the existing address API contract; only parse the explicit suffix we write.
export function splitBuyerAddress(address: string): AddressParts {
  const match = /^(.*?)\nCity \/ District: ([^\n]*)\nState: ([^\n]*)\nPIN Code: (\d{0,6})$/s.exec(address);
  return match ? { area: match[1], city: match[2], state: match[3], pin: match[4] } : { area: address, city: "", state: "", pin: "" };
}
export function joinBuyerAddress(a: AddressParts) {
  if (!a.pin && !a.city && !a.state) return a.area;
  return `${a.area}\nCity / District: ${a.city}\nState: ${a.state}\nPIN Code: ${a.pin}`;
}
export async function lookupPin(pin: string, signal: AbortSignal) {
  if (!/^[1-9]\d{5}$/.test(pin)) throw Error("Enter a valid 6-digit PIN Code.");
  const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal, credentials: "omit" });
  if (!response.ok) throw Error("PIN lookup unavailable. Enter City / District and State manually.");
  const result = await response.json();
  const offices = Array.isArray(result) ? result[0]?.PostOffice : undefined;
  if (result?.[0]?.Status !== "Success" || !Array.isArray(offices) || !offices.length)
    throw Error("PIN Code not found. Check it or enter address details manually.");
  const places = offices.filter((p: { District?: unknown; State?: unknown }) => typeof p.District === "string" && typeof p.State === "string");
  if (!places.length || places.some(p => p.District !== places[0].District || p.State !== places[0].State))
    throw Error("Multiple locations found. Enter City / District and State manually.");
  return { city: places[0].District as string, state: places[0].State as string };
}

import { INDIAN_STATES } from "./constants.ts";

interface PostOffice {
  District: string;
  State: string;
}

/** India Post's spelling of a state, as it is spelled in our list. */
function matchState(name: string) {
  const wanted = name.toLowerCase().replaceAll("&", "and").trim();
  return wanted
    ? INDIAN_STATES.find((state) => state.toLowerCase().includes(wanted))
    : undefined;
}

/**
 * The district and state of a PIN code, or null if it can't be found. It only
 * saves typing, so a failed lookup is not an error: the fields stay editable.
 */
export async function lookupPincode(pincode: string) {
  if (!/^[1-9]\d{5}$/.test(pincode)) return null;
  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      signal: AbortSignal.timeout(8000),
    });
    const [result] = (await response.json()) as [{ PostOffice: PostOffice[] | null }];
    const office = result.PostOffice?.[0];
    const state = office && matchState(office.State);
    return state && office.District ? { city: office.District.trim(), state } : null;
  } catch {
    return null;
  }
}

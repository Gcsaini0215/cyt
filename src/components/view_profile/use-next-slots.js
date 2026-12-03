import React from "react";
import { fetchData } from "../../utils/actions";
import { BookedSlotsUrl } from "../../utils/url";
import { nextOpenSlots } from "../../utils/next-slot";

/* The therapist's next open slots — same rules as the booking page (weekly hours minus booked and
   past slots). Starts from the weekly hours alone, then drops the booked ones once they load.
   Used by the profile header (first slot) and the booking panel (a few slots as buttons). */
export function useNextSlots(pageData, limit = 4) {
  const [slots, setSlots] = React.useState([]);
  React.useEffect(() => {
    let alive = true;
    const avail = pageData?.availabilities || [];
    if (!avail.length) { setSlots([]); return undefined; }
    setSlots(nextOpenSlots(avail, new Set(), limit));
    fetchData(BookedSlotsUrl + pageData._id)
      .then((r) => { if (alive && r?.status && Array.isArray(r.data)) setSlots(nextOpenSlots(avail, new Set(r.data), limit)); })
      .catch(() => { /* keep the estimate from weekly hours */ });
    return () => { alive = false; };
  }, [pageData?._id, pageData?.availabilities, limit]);
  return slots;
}

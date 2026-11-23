import { useEffect, useState } from "react";

/** False during SSR and hydration; true once running in the browser. */
export function useMounted() {
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	return mounted;
}

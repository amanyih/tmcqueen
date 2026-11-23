/**
 * Share-card image URLs. The version busts browser and chat-app caches when
 * the card's design changes; a race's status is in the URL so a lobby's
 * invite card and its results card are cached separately.
 */
export const CARD_VERSION = 2;

export const raceCardImage = (id: string, status: string) =>
	`/api/card/race/${id}?s=${status.toLowerCase()}&v=${CARD_VERSION}`;

export const testCardImage = (query: string) =>
	`/api/card/test?${query}&v=${CARD_VERSION}`;

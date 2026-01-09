import {
	createSearchParamsCache,
	parseAsBoolean,
	parseAsInteger,
	parseAsString,
} from "nuqs/server";

export const practiceSearchParams = {
	mode: parseAsString.withDefault("time"),
	subMode: parseAsInteger.withDefault(15),
	language: parseAsString.withDefault("english"),
	punctuation: parseAsBoolean.withDefault(false),
	numbers: parseAsBoolean.withDefault(false),
};

export const practiceSearchParamsCache =
	createSearchParamsCache(practiceSearchParams);

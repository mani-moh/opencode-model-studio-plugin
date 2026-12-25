// Older servers and imported records may omit arrays or include invalid entries.
export function stringArray(value) {
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}
export function verificationMatches(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter((item) => typeof item?.label === "string" &&
        (item.probability == null || Number.isFinite(item.probability)));
}
export function styleMatches(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter((item) => typeof item?.displayName === "string" && Number.isFinite(item.similarity));
}

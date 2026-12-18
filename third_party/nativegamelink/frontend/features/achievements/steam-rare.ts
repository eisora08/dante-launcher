import { resolveSteamClassModule } from '../../steam/class-module-cache';

export interface SteamRareAchievementClasses {
	wrapper: string;
	glowRoot: string;
	glowContainer: string;
	glow: string;
	iconGlow: string;
	icon: string;
	noAnimation: string;
}

export const FALLBACK_RARE_CLASSES: Readonly<SteamRareAchievementClasses> = Object.freeze({
	wrapper: 'Ii1w0bG4Pcc-',
	glowRoot: 'BBTroHQoCyM-',
	glowContainer: 'iDBkiENX-Ts-',
	glow: 'u9pUjr0QdPk-',
	iconGlow: '_9jZJV0arj-M-',
	icon: 'CpZizjFgqhQ-',
	noAnimation: 'UCZbKArifMI-',
});

const RARE_CLASS_MODULE_FALLBACK = {
	AchievementIconWrapper: FALLBACK_RARE_CLASSES.wrapper,
	RareAchievementIconGlowContainerRoot: FALLBACK_RARE_CLASSES.glowRoot,
	RareAchievementIconGlowContainer: FALLBACK_RARE_CLASSES.glowContainer,
	RareAchievementIconGlow: FALLBACK_RARE_CLASSES.glow,
	IconGlow: FALLBACK_RARE_CLASSES.iconGlow,
	Icon: FALLBACK_RARE_CLASSES.icon,
	RareAchievementNoAnimation: FALLBACK_RARE_CLASSES.noAnimation,
};

/**
 * Resolves Steam's official rare achievement CSS class names directly from
 * the owning document's loaded Webpack exports, with a bounded fallback retry.
 */
export function getSteamRareAchievementClasses(doc?: Document): SteamRareAchievementClasses {
	const { classes: mod, native } = resolveSteamClassModule(
		module => typeof module.RareAchievementIconGlowContainerRoot === 'string'
			&& typeof module.RareAchievementIconGlow === 'string',
		RARE_CLASS_MODULE_FALLBACK,
		doc,
	);
	if (!native) return FALLBACK_RARE_CLASSES;
	return {
		wrapper: String(mod.AchievementIconWrapper || FALLBACK_RARE_CLASSES.wrapper),
		glowRoot: String(mod.RareAchievementIconGlowContainerRoot || FALLBACK_RARE_CLASSES.glowRoot),
		glowContainer: String(mod.RareAchievementIconGlowContainer || FALLBACK_RARE_CLASSES.glowContainer),
		glow: String(mod.RareAchievementIconGlow || FALLBACK_RARE_CLASSES.glow),
		iconGlow: String(mod.IconGlow || FALLBACK_RARE_CLASSES.iconGlow),
		icon: String(mod.Icon || FALLBACK_RARE_CLASSES.icon),
		noAnimation: String(mod.RareAchievementNoAnimation || FALLBACK_RARE_CLASSES.noAnimation),
	};
}

/**
 * Generates the official Steam 1:1 nested 3-level glow container DOM structure:
 * <div class="gdl-rare-glow-root [SteamRareRoot]">
 *   <div class="gdl-rare-glow-container [SteamRareContainer]">
 *     <div class="gdl-rare-glow [SteamRareGlow]"></div>
 *   </div>
 * </div>
 */
export function renderSteamRareGlowHtml(classes = getSteamRareAchievementClasses()): string {
	return `<div class="gdl-rare-glow-root ${classes.glowRoot}"><div class="gdl-rare-glow-container ${classes.glowContainer}"><div class="gdl-rare-glow ${classes.glow}"></div></div></div>`;
}

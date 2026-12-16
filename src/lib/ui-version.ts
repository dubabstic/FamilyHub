/**
 * Version de l'interface : V1 (design actuel) ou V2 (nouveau design).
 * Simple préférence d'affichage, gardée sur l'appareil (localStorage) : aucune donnée
 * familiale, rien en base. Le choix est posé sur <html data-ui-version="…"> ;
 * les styles et composants V2 ne s'appliquent que sous data-ui-version="v2".
 */
export const UI_VERSIONS = ["v1", "v2"] as const;
export type UiVersion = (typeof UI_VERSIONS)[number];

export const UI_VERSION_STORAGE_KEY = "familyhub:ui-version";
export const DEFAULT_UI_VERSION: UiVersion = "v1";

export function parseUiVersion(value: unknown): UiVersion {
  return value === "v2" ? "v2" : DEFAULT_UI_VERSION;
}

/**
 * Petit script lancé avant l'affichage de la page : il remet la version choisie
 * tout de suite, pour éviter un « flash » de l'autre design au chargement.
 */
export const UI_VERSION_BOOT_SCRIPT = `try{var v=localStorage.getItem(${JSON.stringify(
  UI_VERSION_STORAGE_KEY,
)});document.documentElement.dataset.uiVersion=v==="v2"?"v2":"v1"}catch(e){}`;

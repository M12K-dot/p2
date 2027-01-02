/** Les mots que la page donne aux scènes : les vrais textes du site. */
import { motsDeScene } from "../../../../apps/web/src/components/univers/royaume-des-regles/mots";
import { royaumeEn, royaumeFr } from "../../../../apps/web/src/i18n/royaume";
import { universFr } from "../../../../apps/web/src/i18n/univers";
export const MOTS = motsDeScene(process.env.BANC_LANGUE === "en" ? royaumeEn : royaumeFr, universFr.f);

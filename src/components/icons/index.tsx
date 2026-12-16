/**
 * Point d'entrée unique de toutes les icônes de l'app.
 *
 * Chaque icône existe en deux styles, rendus tous les deux par le serveur ;
 * le CSS (globals.css, classes .ico-v1 / .ico-v2) n'en montre qu'un selon
 * <html data-ui-version> : bascule V1/V2 instantanée, sans décalage.
 *  - V1 : Lucide, trait fin (inchangé).
 *  - V2 : Phosphor « duotone » : formes arrondies, trait doux et un léger
 *    fond teinté dans l'icône, pour le style organique et chaleureux.
 *    Les signes simples (plus, croix, flèches…) n'ont pas de fond à teinter :
 *    ils passent en trait arrondi « bold » pour rester lisibles.
 *
 * Pour ajouter une icône : l'ajouter ici (une paire Lucide + Phosphor),
 * puis l'importer depuis "@/components/icons", jamais directement.
 */
import {
  ArrowCounterClockwise as PhArrowCounterClockwise,
  ArrowRight as PhArrowRight,
  Baby as PhBaby,
  Backpack as PhBackpack,
  BookOpen as PhBookOpen,
  Cake as PhCake,
  DownloadSimple as PhDownloadSimple,
  FileText as PhFileText,
  Image as PhImage,
  CalendarDots as PhCalendarDots,
  CalendarHeart as PhCalendarHeart,
  CaretDown as PhCaretDown,
  CaretLeft as PhCaretLeft,
  CaretRight as PhCaretRight,
  Check as PhCheck,
  CheckCircle as PhCheckCircle,
  Clock as PhClock,
  CookingPot as PhCookingPot,
  Eye as PhEye,
  EyeSlash as PhEyeSlash,
  ForkKnife as PhForkKnife,
  Heartbeat as PhHeartbeat,
  House as PhHouse,
  Lightbulb as PhLightbulb,
  List as PhList,
  Lock as PhLock,
  LockOpen as PhLockOpen,
  MapPin as PhMapPin,
  Minus as PhMinus,
  PencilSimple as PhPencilSimple,
  Play as PhPlay,
  Plus as PhPlus,
  Shapes as PhShapes,
  ShieldCheck as PhShieldCheck,
  ShieldWarning as PhShieldWarning,
  ShoppingCartSimple as PhShoppingCartSimple,
  Shuffle as PhShuffle,
  SignOut as PhSignOut,
  Snowflake as PhSnowflake,
  Sparkle as PhSparkle,
  Star as PhStar,
  Thermometer as PhThermometer,
  Trash as PhTrash,
  User as PhUser,
  Users as PhUsers,
  X as PhX,
} from "@phosphor-icons/react/dist/ssr";
import type { IconProps as PhProps, IconWeight } from "@phosphor-icons/react";
import {
  ArrowRight as LArrowRight,
  Baby as LBaby,
  BookOpen as LBookOpen,
  Cake as LCake,
  CalendarDays as LCalendarDays,
  CalendarHeart as LCalendarHeart,
  Check as LCheck,
  CheckCircle2 as LCheckCircle2,
  ChevronDown as LChevronDown,
  ChevronLeft as LChevronLeft,
  ChevronRight as LChevronRight,
  Clock as LClock,
  CookingPot as LCookingPot,
  Download as LDownload,
  Eye as LEye,
  EyeOff as LEyeOff,
  FileText as LFileText,
  HeartPulse as LHeartPulse,
  Lightbulb as LLightbulb,
  House as LHouse,
  Image as LImage,
  Lock as LLock,
  LockOpen as LLockOpen,
  LogOut as LLogOut,
  MapPin as LMapPin,
  Minus as LMinus,
  Pencil as LPencil,
  Menu as LMenu,
  Play as LPlay,
  Plus as LPlus,
  RotateCcw as LRotateCcw,
  School as LSchool,
  Shapes as LShapes,
  ShieldAlert as LShieldAlert,
  ShieldCheck as LShieldCheck,
  ShoppingCart as LShoppingCart,
  Shuffle as LShuffle,
  Snowflake as LSnowflake,
  Sparkles as LSparkles,
  Star as LStar,
  Refrigerator as LRefrigerator,
  Trash2 as LTrash2,
  User as LUser,
  Users as LUsers,
  Utensils as LUtensils,
  X as LX,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "@/lib/cn";

export type IconProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
  "aria-label"?: string;
};

export type AppIcon = ComponentType<IconProps>;

type PhIcon = ComponentType<PhProps>;

function pair(V1: LucideIcon, V2: PhIcon, name: string, glyph = false): AppIcon {
  function Icon({ size = 24, strokeWidth, className, ...rest }: IconProps) {
    // Trait épais en V1 (coches) → « bold » ; icône remplie (favori) → « fill » ; sinon duotone.
    const weight: IconWeight = /(^|\s)fill-/.test(className ?? "")
      ? "fill"
      : (strokeWidth ?? 0) >= 2.5
        ? "bold"
        : glyph
          ? "bold"
          : "duotone";
    return (
      <>
        <V1 size={size} strokeWidth={strokeWidth} className={cn("ico-v1", className)} {...rest} />
        <V2 size={size} weight={weight} className={cn("ico-v2", className)} {...rest} />
      </>
    );
  }
  Icon.displayName = `Icon(${name})`;
  return Icon;
}

export const ArrowRight = pair(LArrowRight, PhArrowRight, "ArrowRight", true);
export const Baby = pair(LBaby, PhBaby, "Baby");
export const BookOpen = pair(LBookOpen, PhBookOpen, "BookOpen");
export const Cake = pair(LCake, PhCake, "Cake");
export const CalendarDays = pair(LCalendarDays, PhCalendarDots, "CalendarDays");
export const CalendarHeart = pair(LCalendarHeart, PhCalendarHeart, "CalendarHeart");
export const Check = pair(LCheck, PhCheck, "Check", true);
export const CheckCircle2 = pair(LCheckCircle2, PhCheckCircle, "CheckCircle2");
export const ChevronDown = pair(LChevronDown, PhCaretDown, "ChevronDown", true);
export const ChevronLeft = pair(LChevronLeft, PhCaretLeft, "ChevronLeft", true);
export const ChevronRight = pair(LChevronRight, PhCaretRight, "ChevronRight", true);
export const Clock = pair(LClock, PhClock, "Clock");
export const Download = pair(LDownload, PhDownloadSimple, "Download");
export const Eye = pair(LEye, PhEye, "Eye");
export const EyeOff = pair(LEyeOff, PhEyeSlash, "EyeOff");
export const FileText = pair(LFileText, PhFileText, "FileText");
export const HeartPulse = pair(LHeartPulse, PhHeartbeat, "HeartPulse");
export const House = pair(LHouse, PhHouse, "House");
export const ImageIcon = pair(LImage, PhImage, "Image");
export const Lock = pair(LLock, PhLock, "Lock");
export const LockOpen = pair(LLockOpen, PhLockOpen, "LockOpen");
export const LogOut = pair(LLogOut, PhSignOut, "LogOut");
export const MapPin = pair(LMapPin, PhMapPin, "MapPin");
export const Menu = pair(LMenu, PhList, "Menu", true);
export const Pencil = pair(LPencil, PhPencilSimple, "Pencil");
export const Play = pair(LPlay, PhPlay, "Play");
export const Plus = pair(LPlus, PhPlus, "Plus", true);
export const RotateCcw = pair(LRotateCcw, PhArrowCounterClockwise, "RotateCcw", true);
export const School = pair(LSchool, PhBackpack, "School");
export const Shapes = pair(LShapes, PhShapes, "Shapes");
export const ShieldAlert = pair(LShieldAlert, PhShieldWarning, "ShieldAlert");
export const ShieldCheck = pair(LShieldCheck, PhShieldCheck, "ShieldCheck");
export const ShoppingCart = pair(LShoppingCart, PhShoppingCartSimple, "ShoppingCart");
export const Shuffle = pair(LShuffle, PhShuffle, "Shuffle", true);
export const Sparkles = pair(LSparkles, PhSparkle, "Sparkles");
export const Star = pair(LStar, PhStar, "Star");
export const Trash2 = pair(LTrash2, PhTrash, "Trash2");
export const User = pair(LUser, PhUser, "User");
export const Users = pair(LUsers, PhUsers, "Users");
export const Utensils = pair(LUtensils, PhForkKnife, "Utensils");
export const X = pair(LX, PhX, "X", true);

// Batch cooking : pot de préparation, frigo, congélateur, conseils, stepper « − ».
export const CookingPot = pair(LCookingPot, PhCookingPot, "CookingPot");
export const Fridge = pair(LRefrigerator, PhThermometer, "Fridge");
export const Snowflake = pair(LSnowflake, PhSnowflake, "Snowflake");
export const Lightbulb = pair(LLightbulb, PhLightbulb, "Lightbulb");
export const Minus = pair(LMinus, PhMinus, "Minus", true);

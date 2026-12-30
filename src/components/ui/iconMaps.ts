import {
  Angry, Anvil, Bandage, Bell, Bird, BookOpen, Church, CircleArrowUp, Clock, CloudLightning, CookingPot, Crosshair, Crown, Dices, Droplet, Droplets,
  Eye, Feather, Flag, Flame, FlameKindling, Gavel, GraduationCap, HatGlasses, Heart, Hourglass, Landmark, Megaphone, Mountain, PackageOpen, PawPrint, RefreshCw,
  Shield, ShieldAlert, ShoppingBag, Skull, Slice, Sparkles, Sprout, Star, Sun, Sunrise, Sword, Swords, Syringe, Target, Tombstone, TriangleAlert,
  Turtle, Truck, VenetianMask, WandSparkles, Wind, Wine, Zap, type LucideIcon,
} from 'lucide-react';
import type { AdvIcon } from '@/data/advSkills';
import type { ClassId } from '@/data/classes';
import type { RelicDef } from '@/data/relics';
import type { AdvIconId } from '@/engine/adventure';

export const RELIC_ICON: Record<RelicDef['icon'], LucideIcon> = {
  dragon: Zap, monk: HatGlasses, tiger: PawPrint, turtle: Turtle, eye: Eye, crown: Crown, hourglass: Hourglass, heart: Heart, bell: Bell, feather: Feather,
  pot: CookingPot, flint: Mountain, whistle: Megaphone, chalice: Wine, phoenix: Bird, sun: Sunrise, wick: FlameKindling,
};

export const ADV_SKILL_ICON: Record<AdvIcon, LucideIcon> = {
  sword: Sword, heart: Heart, shield: Shield, target: Target, wind: Wind, 'cloud-lightning': CloudLightning, dagger: Slice, droplet: Droplet,
  refresh: RefreshCw, sparkles: Sparkles, vampire: Syringe, flame: Flame, skull: Skull, zap: Zap, phoenix: Feather, gavel: Gavel, crown: Crown,
  clock: Clock, swords: Swords, bandage: Bandage,
};

export const EVENT_ICON: Record<AdvIconId, LucideIcon> = {
  sun: Sun, campfire: FlameKindling, altar: Church, merchant: ShoppingBag, chest: PackageOpen, ambush: ShieldAlert, swords: Swords, spring: Droplets,
  trap: TriangleAlert, teacher: GraduationCap, book: BookOpen, mimic: Angry, fairy: WandSparkles, dice: Dices, grave: Tombstone, storm: Wind,
  anvil: Anvil, mushroom: Sprout, wagon: Truck, statue: Landmark, star: Star, mirror: VenetianMask, levelup: CircleArrowUp, skull: Skull,
  crown: Crown, flag: Flag,
};

export const CLASS_ICON: Record<ClassId, LucideIcon> = {
  guardian: Shield, swordsman: Sword, fighter: Swords, strategist: Crosshair,
};

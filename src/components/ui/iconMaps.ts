import {
  Bell, Bird, CookingPot, Crosshair, Crown, Eye, Feather, FlameKindling, HatGlasses, Heart, Hourglass, Megaphone, Mountain, PawPrint, Shield, Sunrise, Sword,
  Swords, Turtle, Wine, Zap, type LucideIcon,
} from 'lucide-react';
import type { ClassId } from '@/data/classes';
import type { RelicDef } from '@/data/relics';

export const RELIC_ICON: Record<RelicDef['icon'], LucideIcon> = {
  dragon: Zap, monk: HatGlasses, tiger: PawPrint, turtle: Turtle, eye: Eye, crown: Crown, hourglass: Hourglass, heart: Heart, bell: Bell, feather: Feather,
  pot: CookingPot, flint: Mountain, whistle: Megaphone, chalice: Wine, phoenix: Bird, sun: Sunrise, wick: FlameKindling,
};

export const CLASS_ICON: Record<ClassId, LucideIcon> = {
  guardian: Shield, swordsman: Sword, fighter: Swords, strategist: Crosshair,
};

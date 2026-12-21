// A made-up product source for the tests (neutral greys and a teal primary: no product's real identity).
import type { BaseColors, TokenSource } from '@v-coder/design-tokens';

export const LIGHT: BaseColors = {
  bg: '#F6F7F8',
  surface: '#FFFFFF',
  'surface-2': '#EEF0F2',
  line: '#DADDE1',
  'line-strong': '#8A9099',
  ink: '#16191D',
  muted: '#5A616B',
  primary: '#0B6E6E',
  'primary-strong': '#085555',
  'primary-soft': '#E0F0F0',
  'on-primary': '#FFFFFF',
  ok: '#17703D',
  'ok-soft': '#E0F2E7',
  warn: '#8F5300',
  'warn-soft': '#FCEFD8',
  bad: '#B3261E',
  'bad-soft': '#FBE5E3',
  info: '#1D5FBF',
  'info-soft': '#E4EDFB',
  overlay: '#000000',
};

export const DARK: BaseColors = {
  bg: '#0F1114',
  surface: '#171A1E',
  'surface-2': '#20242A',
  line: '#2C3138',
  'line-strong': '#6B727C',
  ink: '#EEF0F2',
  muted: '#A3AAB3',
  primary: '#5CC8C8',
  'primary-strong': '#7FD6D6',
  'primary-soft': '#123232',
  'on-primary': '#081414',
  ok: '#5ED394',
  'ok-soft': '#0F3322',
  warn: '#F2B54A',
  'warn-soft': '#36270C',
  bad: '#FF8A80',
  'bad-soft': '#45171A',
  info: '#7DB0FF',
  'info-soft': '#15294A',
  overlay: '#000000',
};

export const SOURCE: TokenSource = {
  light: LIGHT,
  dark: DARK,
  identity: { light: { 'brand-accent': '#C08A1E' }, dark: { 'brand-accent': '#E0B350' } },
};

/** A copy of the source with some light/dark colours changed. */
export function withColors(light: Partial<BaseColors>, dark: Partial<BaseColors> = {}): TokenSource {
  return { ...SOURCE, light: { ...LIGHT, ...light }, dark: { ...DARK, ...dark } };
}

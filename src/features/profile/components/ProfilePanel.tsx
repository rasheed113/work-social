import { useEffect, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { ProfileUpdateInput } from '../api/updateProfile';
import { getProfile } from '../api/getProfile';
import { updateProfile } from '../api/updateProfile';
import { AvatarUploader } from './AvatarUploader';
import { ModernDatePicker } from './ModernDatePicker';
import { PostFeed } from '../../posts/components/PostFeed';
import { supabase } from '../../../lib/supabase/client';
import { navigate } from '../../../app/Router';
import { useOnlinePresence } from '../../presence/useOnlinePresence';
import { OnlineStatusLabel } from '../../presence/OnlineStatusLabel';

type Profile = { id:string; username:string; display_name:string; bio:string|null; avatar_url:string|null; date_of_birth:string|null; gender:string|null; location:string|null; website:string|null; created_at:string; updated_at:string; };
interface ProfilePanelProps { profileId:string; viewerId?:string; }
function formatJoinedDate(v:string){const d=new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString(undefined,{year:'numeric',month:'long'});}

const profilePremiumStyles = `
  .premium-profile-panel { min-width: 0; color: #111827; font-family: 'Poppins', sans-serif; }
  .premium-profile-panel .profile-state-card,
  .premium-profile-panel .profile-hero-card,
  .premium-profile-panel .profile-joined-card {
    min-width: 0; box-sizing: border-box; overflow: hidden; position: relative;
    border: 1px solid rgba(148,183,220,.32); border-radius: 22px; background: linear-gradient(145deg,rgba(255,255,255,.97),rgba(242,249,255,.91) 58%,rgba(236,254,255,.86));
    box-shadow: 0 12px 30px rgba(37,99,235,.075),0 2px 8px rgba(15,23,42,.035),inset 0 1px 0 rgba(255,255,255,.98); backdrop-filter:blur(13px); -webkit-backdrop-filter:blur(13px);
  }
  .premium-profile-panel .profile-state-card { padding: 22px; }
  .premium-profile-panel .profile-state-card h2 { margin:0 0 7px; font-size:20px; font-weight:900; letter-spacing:-.025em; color:#111827; }
  .premium-profile-panel .profile-state-card p { margin:6px 0; color:#4B5563; line-height:1.55; }
  .premium-profile-panel .profile-state-card button,
  .premium-profile-panel .profile-action-button {
    border:1px solid #E5E7EB; border-radius:999px; padding:9px 14px; min-height:38px;
    background:#F8F9FA; color:#4B5563; font:inherit; font-size:13px; font-weight:750;
    box-shadow:none; transition:transform .18s ease,border-color .18s ease,background .18s ease,color .18s ease; cursor:pointer;
  }
  .premium-profile-panel .profile-state-card button:hover:not(:disabled),
  .premium-profile-panel .profile-action-button:hover:not(:disabled) { transform:translateY(-1px); border-color:#93C5FD; background:#EFF6FF; color:#1D4ED8; }
  .premium-profile-panel button:disabled { opacity:.58; cursor:default; }.premium-profile-panel .profile-action-button:active,.premium-profile-panel .profile-state-card button:active { transform:scale(.97);box-shadow:inset 0 2px 7px rgba(37,99,235,.10),0 0 0 2px rgba(0,229,255,.10); }
  .premium-profile-panel .profile-hero-card { padding:27px 20px 22px; text-align:center; }
  .premium-profile-panel .profile-hero-card::before { content:'';position:absolute;z-index:0;width:260px;height:190px;top:-112px;left:50%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle,rgba(0,229,255,.18),rgba(37,99,235,.09) 48%,transparent 72%);pointer-events:none; }.premium-profile-panel .profile-hero-card::after { content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.22),transparent 42%);pointer-events:none; }
  .premium-profile-panel .profile-avatar { position:relative; z-index:1; display:inline-block; border:4px solid #FFFFFF; outline:1px solid #E5E7EB; border-radius:50%; object-fit:cover; box-shadow:0 2px 8px rgba(17,24,39,.08); }
  .premium-profile-panel .profile-fallback-avatar { position:relative; z-index:1; display:inline-grid; place-items:center; width:112px; height:112px; border-radius:50%; background:#EFF6FF; border:4px solid #FFFFFF; box-shadow:0 2px 8px rgba(17,24,39,.08); font-size:38px; color:#2563EB; }
  .premium-profile-panel .profile-name { position:relative; z-index:1; margin:16px 0 5px; font-size:clamp(23px,5vw,31px); line-height:1.1; font-weight:900; letter-spacing:-.03em; color:#111827; }
  .premium-profile-panel .profile-handle { position:relative; z-index:1; margin:4px 0; color:#6B7280; font-size:13px; font-weight:700; }
  .premium-profile-panel .profile-bio { position:relative; z-index:1; margin:7px auto; max-width:680px; color:#4B5563; line-height:1.55; }
  .premium-profile-panel .profile-location { position:relative; z-index:1; margin:7px 0; color:#6B7280; font-size:13px; }
  .premium-profile-panel .profile-actions { position:relative; z-index:2; display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-top:17px; }
  .premium-profile-panel .profile-action-button.primary { background:#2563EB; border-color:#2563EB; color:#FFFFFF; box-shadow:none; }
  .premium-profile-panel .profile-action-button.primary:hover:not(:disabled) { background:#1D4ED8; border-color:#1D4ED8; color:#FFFFFF; }
  .premium-profile-panel .profile-action-button.danger { color:#B4232D; background:#FEF2F2; border-color:#FECACA; }
  .premium-profile-panel .profile-action-button.danger:hover:not(:disabled) { color:#991B1B; background:#FEE2E2; border-color:#FCA5A5; }
  .premium-profile-panel .profile-feedback { position:relative; z-index:2; margin:10px 0 0; padding:8px 11px; border:1px solid #E5E7EB; border-radius:11px; background:#F8F9FA; color:#4B5563; font-size:12px; }
  .premium-profile-panel .profile-feedback[role="alert"] { border-color:#FECACA; background:#FEF2F2; color:#B4232D; }
  .premium-profile-panel .profile-feed-wrap { min-width:0; margin-top:16px; }
  .premium-profile-panel .profile-joined-card { margin-top:16px; padding:13px 16px; text-align:center; border-radius:17px; background:linear-gradient(145deg,rgba(255,255,255,.94),rgba(239,248,255,.90));border-color:rgba(148,183,220,.30);box-shadow:0 8px 20px rgba(37,99,235,.055),inset 0 1px 0 #fff; }
  .premium-profile-panel .profile-joined-card p { margin:0; color:#6B7280; font-size:13px; font-weight:700; }
  .premium-profile-panel .profile-joined-card p::before { content:'✦'; margin-right:7px; color:#2563EB; }

  .premium-profile-panel .profile-hero-card,
  .premium-profile-panel .profile-state-card,
  .premium-profile-panel .profile-joined-card,
  .premium-profile-panel.edit-profile-card,
  .premium-profile-panel .edit-profile-card {
    border:1px solid rgba(119,166,218,.34);
    background:linear-gradient(145deg,rgba(255,255,255,.97) 0%,rgba(242,248,255,.94) 58%,rgba(235,252,255,.88) 100%);
    box-shadow:0 16px 38px rgba(37,99,235,.085),0 3px 10px rgba(15,23,42,.035),inset 0 1px 0 rgba(255,255,255,.98);
    backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  }
  .premium-profile-panel .profile-hero-card { isolation:isolate; }
  .premium-profile-panel .profile-hero-card::before { width:340px;height:240px;top:-138px;background:radial-gradient(circle,rgba(0,229,255,.22),rgba(37,99,235,.12) 48%,transparent 72%); }
  .premium-profile-panel .profile-avatar { outline:2px solid rgba(37,99,235,.22);box-shadow:0 0 0 5px rgba(255,255,255,.82),0 9px 24px rgba(37,99,235,.16); }
  .premium-profile-panel .profile-fallback-avatar { outline:2px solid rgba(37,99,235,.20);box-shadow:0 0 0 5px rgba(255,255,255,.82),0 9px 24px rgba(37,99,235,.14); }
  .premium-profile-panel .profile-actions { gap:9px; }
  .premium-profile-panel .profile-action-button { min-height:42px;padding:9px 16px;border-color:rgba(147,177,212,.48);background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(243,248,255,.92));box-shadow:0 4px 12px rgba(37,99,235,.055),inset 0 1px 0 #fff; }
  .premium-profile-panel .profile-action-button.primary { background:linear-gradient(135deg,#2563EB,#3478F6 68%,#159ED4);border-color:rgba(37,99,235,.35);box-shadow:0 7px 17px rgba(37,99,235,.20),inset 0 1px 0 rgba(255,255,255,.25); }
  .premium-profile-panel .profile-action-button.danger { background:linear-gradient(145deg,#FFF7F7,#FFF0F1);border-color:#FECACA; }
  .premium-profile-panel .profile-feedback { border-radius:13px;box-shadow:0 4px 12px rgba(37,99,235,.045); }
  .premium-profile-panel .profile-feed-wrap { border-radius:20px; }
  .premium-profile-panel .edit-profile-heading,.premium-profile-panel h2 { letter-spacing:-.03em; }
  .premium-profile-panel .edit-profile-card .edit-profile-avatar { border-color:rgba(119,166,218,.32);background:linear-gradient(145deg,rgba(255,255,255,.84),rgba(235,248,255,.78));box-shadow:inset 0 1px 0 #fff,0 6px 18px rgba(37,99,235,.045); }
  .premium-profile-panel .edit-profile-card .edit-profile-field>span { color:#344256;font-size:12px;letter-spacing:.01em; }
  .premium-profile-panel .edit-profile-card input,
  .premium-profile-panel .edit-profile-card textarea,
  .premium-profile-panel .edit-profile-card select {
    border:1px solid rgba(119,166,218,.42);border-radius:11px;
    background:linear-gradient(180deg,rgba(255,255,255,.98),rgba(249,252,255,.94));
    box-shadow:inset 0 1px 2px rgba(15,23,42,.025),0 4px 13px rgba(37,99,235,.045);
    min-height:43px;padding:10px 12px;
  }
  .premium-profile-panel .edit-profile-card textarea { min-height:86px; }
  .premium-profile-panel .edit-profile-card input:focus,
  .premium-profile-panel .edit-profile-card textarea:focus,
  .premium-profile-panel .edit-profile-card select:focus { border-color:#60A5FA;box-shadow:0 0 0 3px rgba(37,99,235,.13),0 5px 16px rgba(37,99,235,.06); }
  .premium-profile-panel .edit-profile-card .modern-date-trigger,
  .premium-profile-panel .edit-profile-card .modern-gender-trigger,
  .premium-profile-panel .edit-profile-card .tag-privacy-trigger {
    min-height:46px;border:1px solid rgba(119,166,218,.42);border-radius:11px;
    background:linear-gradient(180deg,#fff,#F7FBFF);box-shadow:0 4px 13px rgba(37,99,235,.045),inset 0 1px 0 #fff;
  }
  .premium-profile-panel .edit-profile-card .modern-calendar-popover,
  .premium-profile-panel .edit-profile-card .modern-gender-options,
  .premium-profile-panel .edit-profile-card .tag-privacy-options {
    border:1px solid rgba(119,166,218,.38);border-radius:16px;
    background:rgba(255,255,255,.98);box-shadow:0 16px 36px rgba(17,48,91,.14),inset 0 1px 0 #fff;
    backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  }
  .premium-profile-panel .edit-profile-card .modern-calendar-nav button,
  .premium-profile-panel .edit-profile-card .modern-calendar-day,
  .premium-profile-panel .edit-profile-card .modern-gender-option,
  .premium-profile-panel .edit-profile-card .tag-privacy-option { transition:background .16s ease,color .16s ease,transform .16s ease; }
  .premium-profile-panel .edit-profile-card .modern-calendar-nav button:hover,
  .premium-profile-panel .edit-profile-card .modern-calendar-day:hover,
  .premium-profile-panel .edit-profile-card .modern-gender-option:hover,
  .premium-profile-panel .edit-profile-card .tag-privacy-option:hover { background:#EFF7FF;color:#1D4ED8; }
  .premium-profile-panel .edit-profile-card .edit-profile-actions button { min-height:42px;padding:9px 17px;box-shadow:0 4px 12px rgba(37,99,235,.07); }
  .premium-profile-panel .edit-profile-card .edit-save { background:linear-gradient(135deg,#2563EB,#3478F6 68%,#159ED4);box-shadow:0 7px 16px rgba(37,99,235,.18); }

  .premium-profile-panel.edit-profile-card .edit-profile-avatar { border-color:rgba(119,166,218,.32);background:linear-gradient(145deg,rgba(255,255,255,.84),rgba(235,248,255,.78));box-shadow:inset 0 1px 0 #fff,0 6px 18px rgba(37,99,235,.045); }
  .premium-profile-panel.edit-profile-card .edit-profile-field>span { color:#344256;font-size:12px;letter-spacing:.01em; }
  .premium-profile-panel.edit-profile-card input,
  .premium-profile-panel.edit-profile-card textarea,
  .premium-profile-panel.edit-profile-card select { border:1px solid rgba(119,166,218,.42);border-radius:11px;background:linear-gradient(180deg,rgba(255,255,255,.98),rgba(249,252,255,.94));box-shadow:inset 0 1px 2px rgba(15,23,42,.025),0 4px 13px rgba(37,99,235,.045);min-height:43px;padding:10px 12px; }
  .premium-profile-panel.edit-profile-card textarea { min-height:86px; }
  .premium-profile-panel.edit-profile-card input:focus,
  .premium-profile-panel.edit-profile-card textarea:focus,
  .premium-profile-panel.edit-profile-card select:focus { border-color:#60A5FA;box-shadow:0 0 0 3px rgba(37,99,235,.13),0 5px 16px rgba(37,99,235,.06); }
  .premium-profile-panel.edit-profile-card .modern-date-trigger,
  .premium-profile-panel.edit-profile-card .modern-gender-trigger,
  .premium-profile-panel.edit-profile-card .tag-privacy-trigger { min-height:46px;border:1px solid rgba(119,166,218,.42);border-radius:11px;background:linear-gradient(180deg,#fff,#F7FBFF);box-shadow:0 4px 13px rgba(37,99,235,.045),inset 0 1px 0 #fff; }
  .premium-profile-panel.edit-profile-card .modern-calendar-popover,
  .premium-profile-panel.edit-profile-card .modern-gender-options,
  .premium-profile-panel.edit-profile-card .tag-privacy-options { border:1px solid rgba(119,166,218,.38);border-radius:16px;background:rgba(255,255,255,.98);box-shadow:0 16px 36px rgba(17,48,91,.14),inset 0 1px 0 #fff;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px); }
  .premium-profile-panel.edit-profile-card .edit-profile-actions button { min-height:42px;padding:9px 17px;box-shadow:0 4px 12px rgba(37,99,235,.07); }
  .premium-profile-panel.edit-profile-card .edit-save { background:linear-gradient(135deg,#2563EB,#3478F6 68%,#159ED4);box-shadow:0 7px 16px rgba(37,99,235,.18); }

  .premium-profile-panel .privacy-setting { padding:15px 0;border-top:1px solid rgba(148,163,184,.22); }
  .premium-profile-panel .privacy-setting strong { color:#172B45!important; }
  .premium-profile-panel .privacy-setting p { color:#64748B!important; }
  .premium-profile-panel button:focus-visible,
  .premium-profile-panel input:focus-visible,
  .premium-profile-panel textarea:focus-visible,
  .premium-profile-panel select:focus-visible { outline:3px solid rgba(37,99,235,.18);outline-offset:2px; }
  .premium-profile-panel button { -webkit-tap-highlight-color:transparent; }
  @media(max-width:767px) {
    .premium-profile-panel.edit-profile-card,.premium-profile-panel .edit-profile-card { padding:15px; }
    .premium-profile-panel .profile-actions { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch; }
    .premium-profile-panel .profile-action-button { width:100%;min-width:0;min-height:43px;padding:8px 9px;white-space:normal; }
    .premium-profile-panel .edit-profile-card .edit-profile-actions { display:grid;grid-template-columns:repeat(2,minmax(0,1fr)); }
    .premium-profile-panel .edit-profile-card .edit-profile-actions button { width:100%; }
  }
  @media(max-width:380px) {
    .premium-profile-panel .profile-hero-card { padding:21px 11px 17px; }
    .premium-profile-panel .profile-actions { gap:7px; }
    .premium-profile-panel .profile-action-button { font-size:11.5px;padding:8px 6px; }
  }
  @media(prefers-reduced-motion:reduce) {
    .premium-profile-panel *, .premium-profile-panel *::before, .premium-profile-panel *::after { scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important; }
  }

  @media (prefers-reduced-motion:reduce) {.premium-profile-panel .profile-state-card button,.premium-profile-panel .profile-action-button{transition:none!important}}
  @media (max-width:767px) {
    .premium-profile-panel .profile-hero-card { padding:23px 14px 19px; border-radius:19px; }
    .premium-profile-panel .profile-name { font-size:23px; }
    .premium-profile-panel .profile-action-button,.premium-profile-panel .profile-state-card button { min-height:36px; padding:8px 11px; font-size:12.5px; }
    .premium-profile-panel .profile-state-card { padding:17px; border-radius:19px; }
  }

  .premium-profile-panel .profile-confirm-backdrop { position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:20px;background:rgba(15,23,42,.42);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px); }
  .premium-profile-panel .profile-confirm-dialog { width:min(100%,380px);box-sizing:border-box;padding:22px;border:1px solid rgba(147,177,212,.42);border-radius:22px;background:linear-gradient(145deg,#fff 0%,#f4f7ff 65%,#eefbff 100%);box-shadow:0 24px 70px rgba(15,23,42,.24);text-align:center; }
  .premium-profile-panel .profile-confirm-icon { display:grid;place-items:center;width:48px;height:48px;margin:0 auto 12px;border-radius:16px;background:linear-gradient(135deg,#fff1f2,#ffe4e6);color:#be123c;font-size:23px; }
  .premium-profile-panel .profile-confirm-dialog h3 { margin:0;color:#172b45;font-size:18px;font-weight:900; }
  .premium-profile-panel .profile-confirm-dialog p { margin:9px 0 18px;color:#64748b;font-size:13px;line-height:1.55; }
  .premium-profile-panel .profile-confirm-actions { display:grid;grid-template-columns:1fr 1fr;gap:9px; }
  .premium-profile-panel .profile-confirm-actions button { min-height:44px;border:1px solid transparent;border-radius:999px;font:inherit;font-size:13px;font-weight:850;cursor:pointer; }
  .premium-profile-panel .profile-confirm-cancel { background:#eff6ff;color:#1d4ed8;border-color:#dbeafe!important; }
  .premium-profile-panel .profile-confirm-block { background:linear-gradient(135deg,#e11d48,#be123c);color:#fff;box-shadow:0 7px 16px rgba(190,18,60,.18); }
  @media(max-width:360px){.premium-profile-panel .profile-confirm-dialog{padding:18px;border-radius:18px}}
  .premium-profile-panel .profile-cover { position:relative; height:clamp(104px,22vw,168px); margin:-1px -1px 0; overflow:hidden; border-radius:21px 21px 0 0; background:linear-gradient(115deg,#dbeafe 0%,#e9e7ff 38%,#d9f5f5 72%,#fce7f3 100%); }
  .premium-profile-panel .profile-cover::before,.premium-profile-panel .profile-cover::after { content:'';position:absolute;border-radius:50%;pointer-events:none; }
  .premium-profile-panel .profile-cover::before { width:240px;height:240px;right:-48px;top:-130px;background:radial-gradient(circle,rgba(255,255,255,.88),rgba(255,255,255,0) 70%); }
  .premium-profile-panel .profile-cover::after { width:190px;height:190px;left:8%;bottom:-145px;background:rgba(255,255,255,.48); }
  .premium-profile-panel .profile-hero-content { position:relative;z-index:1;margin-top:-58px;padding:0 18px 19px; }
  .premium-profile-panel .profile-avatar,.premium-profile-panel .profile-fallback-avatar { width:112px;height:112px;box-sizing:border-box; }
  .premium-profile-panel .profile-social-counts { position:relative;z-index:1;display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:11px auto 0; }
  .premium-profile-panel .profile-social-counts span { display:inline-flex;align-items:center;gap:5px;min-height:31px;padding:5px 11px;border:1px solid rgba(147,177,212,.36);border-radius:999px;background:linear-gradient(135deg,#fff,#f1f5ff);color:#64748b;font-size:11px;font-weight:750; }
  .premium-profile-panel .profile-social-counts strong { color:#1d4ed8;font-size:12px;font-weight:950; }
  .premium-profile-panel .profile-tabs { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:13px 0 0;padding:6px;border:1px solid rgba(119,166,218,.27);border-radius:15px;background:linear-gradient(135deg,#f8fbff,#f7f5ff); }
  .premium-profile-panel .profile-tab { min-width:0;min-height:42px;border:1px solid transparent;border-radius:11px;background:transparent;color:#64748b;font:inherit;font-size:13px;font-weight:850;cursor:pointer; }
  .premium-profile-panel .profile-tab[aria-selected=true] { border-color:rgba(147,197,253,.65);background:linear-gradient(135deg,#fff,#eff6ff);color:#1d4ed8;box-shadow:0 4px 12px rgba(37,99,235,.09),inset 0 1px 0 #fff; }
  .premium-profile-panel .profile-about-card { min-width:0;margin-top:14px;padding:17px;border:1px solid rgba(119,166,218,.3);border-radius:18px;background:linear-gradient(145deg,#fff,#f5f8ff 65%,#f0fbfc);box-shadow:0 10px 24px rgba(37,99,235,.055),inset 0 1px 0 #fff; }
  .premium-profile-panel .profile-about-card h3 { margin:0 0 12px;color:#172b45;font-size:16px;font-weight:900;letter-spacing:-.02em; }
  .premium-profile-panel .profile-about-row { display:grid;grid-template-columns:34px minmax(0,1fr);align-items:start;gap:10px;padding:11px 0;border-top:1px solid rgba(148,163,184,.18); }
  .premium-profile-panel .profile-about-icon { display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#eff6ff,#f3e8ff);color:#2563eb;font-size:15px; }
  .premium-profile-panel .profile-about-copy { min-width:0;display:grid;gap:3px; }
  .premium-profile-panel .profile-about-copy small { color:#8290a3;font-size:10px;font-weight:850;letter-spacing:.08em;text-transform:uppercase; }
  .premium-profile-panel .profile-about-copy span,.premium-profile-panel .profile-about-copy a { overflow-wrap:anywhere;color:#334155;font-size:13px;font-weight:650;line-height:1.45;text-decoration:none; }
  .premium-profile-panel .profile-about-copy a { color:#1d4ed8; }
  .premium-profile-panel .profile-about-empty { margin:0;color:#8290a3;font-size:12px;line-height:1.5; }
  .premium-profile-panel .profile-joined-card { display:none; }
  @media(max-width:767px) {
    .premium-profile-panel .profile-cover { height:112px;border-radius:18px 18px 0 0; }
    .premium-profile-panel .profile-hero-content { margin-top:-52px;padding:0 13px 16px; }
    .premium-profile-panel .profile-tabs { position:sticky;top:0;z-index:5; }
    .premium-profile-panel .profile-about-card { padding:14px;border-radius:16px; }
  }

  .premium-profile-panel.edit-profile-card {
    max-height:calc(var(--ws-visual-viewport-height,100dvh) - 24px);
    overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
    padding-bottom:calc(18px + env(safe-area-inset-bottom,0px));
    scroll-padding-bottom:calc(96px + env(safe-area-inset-bottom,0px));
  }
  .premium-profile-panel.edit-profile-card .edit-profile-actions {
    position:sticky;bottom:0;z-index:25;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
    padding:12px 0 calc(5px + env(safe-area-inset-bottom,0px));
    background:linear-gradient(180deg,rgba(245,249,255,0),rgba(245,249,255,.96) 24%,rgba(245,249,255,.99));
    backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  }
  .premium-profile-panel.edit-profile-card .edit-profile-actions button { min-width:0;min-height:44px; }
  .premium-profile-panel.edit-profile-card .modern-calendar-popover { max-width:100%; }
  .premium-profile-panel.edit-profile-card .modern-gender-options,
  .premium-profile-panel.edit-profile-card .tag-privacy-options { max-height: min(42vh,280px);overflow-y:auto;overscroll-behavior:contain; }
  @media(max-width:767px) {
    .premium-profile-panel.edit-profile-card { max-height:calc(var(--ws-visual-viewport-height,100dvh) - 14px);border-radius:18px; }
    .premium-profile-panel.edit-profile-card .edit-profile-actions { position:sticky;bottom:0; }
  }

  @media(max-width:360px) {
    .premium-profile-panel .profile-hero-content { padding-left:10px;padding-right:10px; }
    .premium-profile-panel .profile-actions { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .premium-profile-panel .profile-tab { font-size:12px; }
  }

`;

export function ProfilePanel({profileId,viewerId}:ProfilePanelProps){
 const isOwner=!viewerId||viewerId===profileId;
 const presence=useOnlinePresence(viewerId??profileId,isOwner?[]:[profileId]);
 const [profile,setProfile]=useState<Profile|null>(null);
 const [socialCounts,setSocialCounts]=useState<{followers:number;following:number}|null>(null);
 const [activeTab,setActiveTab]=useState<'posts'|'about'>('posts');
 const handleProfileTabKeyDown=(event:ReactKeyboardEvent<HTMLButtonElement>)=>{const tabs=['posts','about'] as const;const current=activeTab==='posts'?0:1;let next=current;if(event.key==='ArrowRight')next=(current+1)%tabs.length;else if(event.key==='ArrowLeft')next=(current+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();const nextTab=tabs[next];setActiveTab(nextTab);document.getElementById(nextTab==='posts'?'profile-posts-tab':'profile-about-tab')?.focus();};
 const [form,setForm]=useState<ProfileUpdateInput>({display_name:'',bio:'',date_of_birth:'',gender:'',location:'',website:''});
 const [editing,setEditing]=useState(false); const [genderMenuOpen,setGenderMenuOpen]=useState(false); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState<string|null>(null); const [saved,setSaved]=useState(false);
 const [privacySettingsOpen,setPrivacySettingsOpen]=useState(false); const [tagPrivacy,setTagPrivacy]=useState<'everyone'|'friends'|'followers'|'off'>('everyone'); const [tagPrivacyMenuOpen,setTagPrivacyMenuOpen]=useState(false); const [showOnlineStatus,setShowOnlineStatus]=useState(true); const [privacyLoading,setPrivacyLoading]=useState(false); const [privacySaving,setPrivacySaving]=useState(false); const [privacyError,setPrivacyError]=useState<string|null>(null); const [privacySaved,setPrivacySaved]=useState(false);
 const [following,setFollowing]=useState(false); const [friend,setFriend]=useState(false); const [blockConfirmOpen,setBlockConfirmOpen]=useState(false); const [friendPending,setFriendPending]=useState(false); const [busyAction,setBusyAction]=useState(false); const [blockedByMe,setBlockedByMe]=useState(false); const [blockedMe,setBlockedMe]=useState(false);

 // Keep profile editor height synchronized with the actual visible viewport, not the
 // layout viewport. Android's keyboard resizes visualViewport while 100dvh can remain
 // larger on some WebView/browser combinations.
 useEffect(()=>{
   const root=document.documentElement;
   const property='--ws-visual-viewport-height';
   const previous=root.style.getPropertyValue(property);
   const viewport=window.visualViewport;
   const update=()=>root.style.setProperty(property,`${Math.max(0,Math.round(viewport?.height??window.innerHeight))}px`);
   update();
   viewport?.addEventListener('resize',update);
   viewport?.addEventListener('scroll',update);
   window.addEventListener('resize',update);
   return()=>{
     viewport?.removeEventListener('resize',update);
     viewport?.removeEventListener('scroll',update);
     window.removeEventListener('resize',update);
     if(previous)root.style.setProperty(property,previous);else root.style.removeProperty(property);
   };
 },[]);

 useEffect(()=>{if(!blockConfirmOpen)return;const handleKeyDown=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'&&!busyAction)setBlockConfirmOpen(false);};window.addEventListener('keydown',handleKeyDown);return()=>window.removeEventListener('keydown',handleKeyDown);},[blockConfirmOpen,busyAction]);

 useEffect(()=>{let active=true;(async()=>{
   setLoading(true);setError(null);
   if(!isOwner&&viewerId){
     const {data:status,error:statusError}=await supabase.rpc('get_block_status',{p_other_id:profileId});
     if(!active)return;
     if(statusError){setError(statusError.message);setLoading(false);return;}
     const row=(status?.[0]??null) as {blocked_by_me?:boolean;blocked_me?:boolean;blocked?:boolean}|null;
     if(row?.blocked_by_me){setBlockedByMe(true);setBlockedMe(false);setLoading(false);return;}
     if(row?.blocked_me){setBlockedMe(true);setLoading(false);return;}
   }
   const {data,error:e}=await getProfile(profileId);if(!active)return;
   if(e||!data){setProfile(null);setError(e?.message??'Profile could not be loaded.');setLoading(false);return;}
   const p=data as Profile;setProfile(p);setForm({display_name:p.display_name??'',bio:p.bio??'',date_of_birth:p.date_of_birth??'',gender:p.gender??'',location:p.location??'',website:p.website??''});setLoading(false);
 })();return()=>{active=false};},[profileId,isOwner,viewerId]);

 useEffect(()=>{let active=true;(async()=>{
   const [{count:followers,error:followersError},{count:following,error:followingError}]=await Promise.all([
     supabase.from('follows').select('follower_id',{count:'exact',head:true}).eq('following_id',profileId),
     supabase.from('follows').select('following_id',{count:'exact',head:true}).eq('follower_id',profileId)
   ]);
   if(!active)return;
   if(followersError||followingError){setSocialCounts(null);return;}
   setSocialCounts({followers:followers??0,following:following??0});
 })();return()=>{active=false};},[profileId]);

 useEffect(()=>{if(isOwner||!viewerId||blockedByMe||blockedMe)return;let active=true;(async()=>{
   const [{data:follows,error:fe},{data:friends,error:fre},{data:req,error:re}]=await Promise.all([
     supabase.from('follows').select('following_id').eq('follower_id',viewerId).eq('following_id',profileId).maybeSingle(),
     supabase.from('friends').select('profile_a_id, profile_b_id').or(`and(profile_a_id.eq.${viewerId},profile_b_id.eq.${profileId}),and(profile_a_id.eq.${profileId},profile_b_id.eq.${viewerId})`).maybeSingle(),
     supabase.from('friend_requests').select('id').eq('sender_id',viewerId).eq('receiver_id',profileId).eq('status','pending').maybeSingle()
   ]);if(!active)return;const e=fe??fre??re;if(e){setError(e.message);return;}setFollowing(Boolean(follows));setFriend(Boolean(friends));setFriendPending(Boolean(req));})();return()=>{active=false};},[isOwner,viewerId,profileId,blockedByMe,blockedMe]);

 const openEditor=()=>{if(!profile||!isOwner)return;setForm({display_name:profile.display_name??'',bio:profile.bio??'',date_of_birth:profile.date_of_birth??'',gender:profile.gender??'',location:profile.location??'',website:profile.website??''});setError(null);setSaved(false);setEditing(true);};
 const openPrivacySettings=async()=>{setPrivacySettingsOpen(true);setPrivacyLoading(true);setPrivacyError(null);setPrivacySaved(false);const {data,error:e}=await supabase.from('user_settings').select('tag_privacy,show_online_status').eq('profile_id',profileId).maybeSingle();if(e)setPrivacyError(e.message);else{setTagPrivacy((data?.tag_privacy??'everyone') as 'everyone'|'friends'|'followers'|'off');setShowOnlineStatus(data?.show_online_status??true);}setPrivacyLoading(false);};
 const savePrivacySettings=async()=>{if(privacySaving)return;setPrivacySaving(true);setPrivacyError(null);setPrivacySaved(false);const {error:e}=await supabase.from('user_settings').upsert({profile_id:profileId,tag_privacy:tagPrivacy,show_online_status:showOnlineStatus},{onConflict:'profile_id'});if(e)setPrivacyError(e.message);else setPrivacySaved(true);setPrivacySaving(false);};
 const handleSave=async()=>{if(!profile||!isOwner)return;const normalized={display_name:form.display_name.trim(),bio:form.bio.trim(),date_of_birth:form.date_of_birth,gender:form.gender,location:form.location.trim(),website:form.website.trim()};if(!normalized.display_name){setError('Display name is required.');return;}setSaving(true);setError(null);const {data,error:e}=await updateProfile(profileId,normalized);if(e||!data){setError(e?.message??'Profile could not be saved.');setSaving(false);return;}setProfile(data as Profile);setEditing(false);setSaved(true);setSaving(false);};
 const toggleFollow=async()=>{if(!viewerId||isOwner||busyAction)return;setBusyAction(true);setError(null);const r=following?await supabase.from('follows').delete().eq('follower_id',viewerId).eq('following_id',profileId):await supabase.from('follows').insert({follower_id:viewerId,following_id:profileId});if(r.error)setError(r.error.message);else{setFollowing(!following);setSocialCounts(current=>current?{...current,followers:Math.max(0,current.followers+(following?-1:1))}:current);}setBusyAction(false);};
 const sendFriendRequest=async()=>{if(!viewerId||isOwner||friend||friendPending||busyAction)return;setBusyAction(true);setError(null);const {error:e}=await supabase.from('friend_requests').insert({sender_id:viewerId,receiver_id:profileId,status:'pending'});if(e)setError(e.message);else setFriendPending(true);setBusyAction(false);};
 const chatWithProfile=async()=>{if(!viewerId||isOwner||busyAction)return;setBusyAction(true);setError(null);const {data:conversation,error:e}=await supabase.rpc('create_direct_conversation',{target_profile:profileId});if(e||!conversation){setError(e?.message??'Could not open chat.');setBusyAction(false);return;}navigate(`/inbox?conversation=${encodeURIComponent(conversation)}`);};
 const blockProfile=async()=>{if(!viewerId||isOwner||busyAction)return;setBusyAction(true);setError(null);const {error:e}=await supabase.rpc('block_user',{p_blocked_id:profileId});if(e){setError(e.message);setBusyAction(false);return;}setBlockConfirmOpen(false);navigate('/');};
 const unblockProfile=async()=>{if(!viewerId||isOwner||busyAction)return;setBusyAction(true);setError(null);const {error:e}=await supabase.rpc('unblock_user',{p_blocked_id:profileId});if(e){setError(e.message);setBusyAction(false);return;}setBlockedByMe(false);navigate(`/profile/${encodeURIComponent(profileId)}`);};

 if(loading)return <section className="premium-profile-panel"><style>{profilePremiumStyles}</style><section className="profile-state-card"><p>Loading profile…</p></section></section>;
 if(blockedByMe)return <section className="premium-profile-panel"><style>{profilePremiumStyles}</style><section className="profile-state-card"><h2>User blocked</h2><p>You have blocked this user. Their profile and content are hidden from you.</p><button type="button" onClick={()=>void unblockProfile()} disabled={busyAction}>{busyAction?'Unblocking…':'Unblock user'}</button></section></section>;
 if(blockedMe)return <section className="premium-profile-panel"><style>{profilePremiumStyles}</style><section className="profile-state-card"><h2>Profile unavailable</h2><p>This profile is not available.</p></section></section>;
 if(error&&!profile)return <section className="premium-profile-panel"><style>{profilePremiumStyles}</style><section className="profile-state-card"><p role="alert">{error}</p></section></section>;
 if(!profile)return <section className="premium-profile-panel"><style>{profilePremiumStyles}</style><section className="profile-state-card"><p>Profile not found.</p></section></section>;
  if((editing||privacySettingsOpen)&&isOwner)return <section className="premium-profile-panel profile-settings-accordion">
    <style>{`${profilePremiumStyles}
      .profile-settings-accordion{display:grid;gap:10px;min-width:0}
      .profile-settings-accordion .settings-section{min-width:0;overflow:visible;border:1px solid rgba(119,166,218,.34);border-radius:17px;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(242,248,255,.94) 62%,rgba(235,252,255,.9));box-shadow:0 9px 24px rgba(37,99,235,.065),inset 0 1px 0 #fff}
      .profile-settings-accordion .settings-section-trigger{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:54px;padding:12px 15px;border:0;border-radius:16px;background:transparent;color:#172554;font:inherit;font-size:15px;font-weight:900;text-align:left;cursor:pointer}
      .profile-settings-accordion .settings-section-trigger:focus-visible{outline:3px solid rgba(37,99,235,.22);outline-offset:2px}
      .profile-settings-accordion .settings-section-trigger span:first-child{display:flex;align-items:center;gap:10px}
      .profile-settings-accordion .settings-section-icon{display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#DBEAFE,#CFFAFE);color:#1D4ED8}
      .profile-settings-accordion .settings-chevron{color:#2563EB;font-size:18px;transition:transform .18s ease}
      .profile-settings-accordion .settings-section-trigger[aria-expanded=true] .settings-chevron{transform:rotate(90deg)}
      .profile-settings-accordion .settings-section-content{padding:0 12px 13px;min-width:0}
      @media(max-width:480px){.profile-settings-accordion{gap:8px}.profile-settings-accordion .settings-section-trigger{min-height:51px;padding:10px 12px;font-size:14px}.profile-settings-accordion .settings-section-content{padding:0 9px 10px}}
    `}</style>
    <section className="settings-section">
      <button type="button" className="settings-section-trigger" aria-expanded={editing&&!privacySettingsOpen} aria-controls="profile-settings-content" onClick={()=>{if(privacySettingsOpen){setPrivacySettingsOpen(false);setEditing(true);}else{setEditing(value=>!value);}}}>
        <span><span className="settings-section-icon" aria-hidden="true">✎</span>Profile Settings</span><span className="settings-chevron" aria-hidden="true">›</span>
      </button>
      {editing&&!privacySettingsOpen&&<div className="settings-section-content" id="profile-settings-content"><style>{`{`${profilePremiumStyles}
     .edit-profile-card { min-width: 0; box-sizing: border-box; padding: 18px; border: 1px solid rgba(148,183,220,.32); border-radius: 20px; background: linear-gradient(145deg,rgba(255,255,255,.97),rgba(242,249,255,.91)); box-shadow: 0 12px 30px rgba(37,99,235,.075),inset 0 1px 0 #fff; backdrop-filter:blur(13px); }
     .edit-profile-card .edit-profile-heading { margin:0 0 14px; font-size:21px; font-weight:900; letter-spacing:-.025em; color:#111827; }
     .edit-profile-card .edit-profile-avatar { padding:13px; margin-bottom:13px; border:1px solid rgba(148,183,220,.30); border-radius:15px; background:linear-gradient(145deg,rgba(255,255,255,.88),rgba(239,248,255,.78)); box-shadow:inset 0 1px 0 #fff; }
     .edit-profile-card .edit-profile-fields { display:grid; gap:10px; }
     .edit-profile-card .modern-date-picker,.edit-profile-card .modern-gender-picker { position:relative; min-width:0; }
     .edit-profile-card .modern-date-trigger,.edit-profile-card .modern-gender-trigger { display:flex; align-items:center; gap:10px; width:100%; min-height:44px; box-sizing:border-box; padding:9px 12px; border:1px solid #E5E7EB; border-radius:10px; background:#FFFFFF; color:#111827; font:inherit; font-size:13px; text-align:left; cursor:pointer; }
     .edit-profile-card .modern-date-trigger:focus-visible,.edit-profile-card .modern-gender-trigger:focus-visible { outline:3px solid rgba(37,99,235,.16); border-color:#2563EB; }
     .edit-profile-card .modern-date-icon { display:grid; place-items:center; width:27px; height:27px; flex:0 0 27px; border-radius:8px; background:#EFF6FF; color:#2563EB; font-size:17px; }
     .edit-profile-card .modern-date-value,.edit-profile-card .modern-gender-value { flex:1; color:#111827; font-weight:650; }
     .edit-profile-card .modern-date-placeholder { flex:1; color:#9CA3AF; font-weight:500; }
     .edit-profile-card .modern-date-chevron,.edit-profile-card .modern-gender-chevron { margin-left:auto; color:#6B7280; font-size:16px; }
     .edit-profile-card .modern-calendar-popover { position:relative; width:100%; box-sizing:border-box; margin-top:7px; padding:13px; border:1px solid #E5E7EB; border-radius:16px; background:#FFFFFF; box-shadow:0 8px 22px rgba(17,24,39,.09); }
     .edit-profile-card .modern-gender-options { position:absolute; top:calc(100% + 7px); left:0; right:0; z-index:50; padding:6px; border:1px solid #E5E7EB; border-radius:14px; background:#FFFFFF; box-shadow:0 12px 30px rgba(17,24,39,.14); }
     .edit-profile-card .modern-calendar-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:13px; }
     .edit-profile-card .modern-calendar-heading>div:first-child { display:grid; gap:2px; }
     .edit-profile-card .modern-calendar-eyebrow { color:#6B7280; font-size:9px; font-weight:850; letter-spacing:.12em; }
     .edit-profile-card .modern-calendar-heading strong { color:#111827; font-size:15px; font-weight:850; }
     .edit-profile-card .modern-calendar-nav { display:flex; gap:5px; }
     .edit-profile-card .modern-calendar-nav button { display:grid; place-items:center; width:31px; height:31px; border:1px solid #E5E7EB; border-radius:9px; background:#F8F9FA; color:#374151; font-size:21px; line-height:1; cursor:pointer; }
     .edit-profile-card .modern-calendar-weekdays,.edit-profile-card .modern-calendar-days { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:3px; }
     .edit-profile-card .modern-calendar-weekdays { margin-bottom:5px; }
     .edit-profile-card .modern-calendar-weekdays span { padding:5px 0; color:#9CA3AF; font-size:10px; font-weight:800; text-align:center; }
     .edit-profile-card .modern-calendar-day { min-width:0; aspect-ratio:1; border:0; border-radius:9px; background:#FFFFFF; color:#374151; font:inherit; font-size:12px; font-weight:650; cursor:pointer; }
     .edit-profile-card .modern-calendar-day:hover { background:#EFF6FF; color:#1D4ED8; }
     .edit-profile-card .modern-calendar-day.outside { color:#C4C9D1; }
     .edit-profile-card .modern-calendar-day.today { box-shadow:inset 0 0 0 1px #93C5FD; color:#1D4ED8; }
     .edit-profile-card .modern-calendar-day.selected { background:#2563EB; color:#FFFFFF; font-weight:850; box-shadow:0 3px 8px rgba(37,99,235,.22); }
     .edit-profile-card .modern-calendar-footer { display:flex; justify-content:space-between; align-items:center; margin-top:10px; padding-top:9px; border-top:1px solid #F3F4F6; }
     .edit-profile-card .modern-calendar-footer button { min-height:32px; padding:6px 12px; border:0; border-radius:9px; font:inherit; font-size:12px; font-weight:800; cursor:pointer; }
     .edit-profile-card .modern-calendar-clear { background:#F3F4F6; color:#6B7280; }
     .edit-profile-card .modern-calendar-done { background:#EFF6FF; color:#1D4ED8; }
     .edit-profile-card .modern-gender-options { display:grid; gap:3px; padding:6px; }
     .edit-profile-card .modern-gender-option { display:flex; align-items:center; justify-content:space-between; width:100%; min-height:40px; padding:8px 10px; border:0; border-radius:9px; background:#FFFFFF; color:#374151; font:inherit; font-size:13px; text-align:left; cursor:pointer; }
     .edit-profile-card .modern-gender-option:hover { background:#F8F9FA; }
     .edit-profile-card .modern-gender-option[aria-selected=true] { background:#EFF6FF; color:#1D4ED8; font-weight:850; }
     .edit-profile-card .modern-gender-check { color:#2563EB; font-weight:900; }
     .edit-profile-card .edit-profile-field { display:grid; gap:5px; min-width:0; }
     .edit-profile-card .edit-profile-field>span { font-size:12px; font-weight:800; color:#4B5563; }
     .edit-profile-card input,.edit-profile-card textarea,.edit-profile-card select { width:100%; min-width:0; box-sizing:border-box; border:1px solid rgba(148,183,220,.40); border-radius:9px; background:rgba(255,255,255,.88); color:#111827; padding:9px 11px; font:inherit; outline:none; box-shadow:inset 0 1px 2px rgba(15,23,42,.025),0 3px 10px rgba(37,99,235,.035); }
     .edit-profile-card textarea { min-height:62px; resize:vertical; }
     .edit-profile-card input:focus,.edit-profile-card textarea:focus,.edit-profile-card select:focus { border-color:#2563EB; box-shadow:0 0 0 3px rgba(37,99,235,.14); }
     .edit-profile-card .edit-profile-actions { display:flex; gap:8px; flex-wrap:wrap; margin-top:13px; }
     .edit-profile-card .edit-profile-actions button { border:1px solid transparent; border-radius:999px; padding:8px 14px; font-weight:800; cursor:pointer; box-shadow:none; }
     .edit-profile-card .edit-save { background:#2563EB; color:#FFFFFF; }
     .edit-profile-card .edit-save:hover:not(:disabled) { background:#1D4ED8; }
     .edit-profile-card .edit-cancel { background:#EFF6FF; border-color:#DBEAFE; color:#1D4ED8; }
     .edit-profile-card button:disabled { opacity:.55; cursor:default; }
     .edit-profile-card .edit-status { margin:9px 0 0; font-size:13px; }
     @media(max-width:767px){.edit-profile-card{padding:15px}.edit-profile-card .edit-profile-heading{font-size:20px}}
   `}`}</style>
   <h2 className="edit-profile-heading">Edit your profile</h2>
   <button type="button" onClick={()=>void openPrivacySettings()} disabled={privacySaving} style={{width:'100%',minHeight:44,marginBottom:13,padding:'9px 13px',border:'1px solid #BFDBFE',borderRadius:10,background:'#EFF6FF',color:'#1D4ED8',fontWeight:850,textAlign:'left',cursor:'pointer'}}>Privacy Settings <span style={{float:'right'}}>›</span></button>
   <div className="edit-profile-avatar"><AvatarUploader userId={profileId} avatarUrl={profile.avatar_url} onUploaded={(url)=>setProfile(p=>p?{...p,avatar_url:url}:p)}/></div>
   <div className="edit-profile-fields">
     <label className="edit-profile-field"><span>Display name</span><input value={form.display_name} onChange={e=>setForm(v=>({...v,display_name:e.target.value}))}/></label>
     <label className="edit-profile-field"><span>Bio</span><textarea value={form.bio} onChange={e=>setForm(v=>({...v,bio:e.target.value}))}/></label>
     <label className="edit-profile-field"><span>Date of birth</span><ModernDatePicker value={form.date_of_birth} onChange={date=>setForm(v=>({...v,date_of_birth:date}))} disabled={saving}/></label>
     <div className="edit-profile-field"><span>Gender</span><div className="modern-gender-picker">
       <button type="button" className="modern-gender-trigger" aria-label="Select gender" aria-haspopup="listbox" aria-expanded={genderMenuOpen} disabled={saving} onClick={()=>setGenderMenuOpen(open=>!open)}>
         <span className="modern-gender-value">{form.gender==='female'?'Female':form.gender==='male'?'Male':form.gender==='non_binary'?'Non-binary':form.gender==='other'?'Other':'Prefer not to say'}</span><span className="modern-gender-chevron" aria-hidden="true">⌄</span>
       </button>
       {genderMenuOpen&&<div className="modern-gender-options" role="listbox" aria-label="Gender options">
         {([{value:'',label:'Prefer not to say'},{value:'female',label:'Female'},{value:'male',label:'Male'},{value:'non_binary',label:'Non-binary'},{value:'other',label:'Other'}] as const).map(option=><button key={option.value||'prefer-not-to-say'} type="button" role="option" aria-selected={form.gender===option.value} className="modern-gender-option" onClick={()=>{setForm(v=>({...v,gender:option.value}));setGenderMenuOpen(false);}}><span>{option.label}</span>{form.gender===option.value&&<span className="modern-gender-check" aria-hidden="true">✓</span>}</button>)}
       </div>}
     </div></div>
     <label className="edit-profile-field"><span>Location</span><input value={form.location} onChange={e=>setForm(v=>({...v,location:e.target.value}))}/></label>
     <label className="edit-profile-field"><span>Website</span><input type="url" value={form.website} onChange={e=>setForm(v=>({...v,website:e.target.value}))}/></label>
   </div>
   {error&&<p className="edit-status" role="alert">{error}</p>}
   <div className="edit-profile-actions"><button className="edit-save" type="button" onClick={()=>void handleSave()} disabled={saving}>{saving?'Saving…':'Save profile'}</button><button className="edit-cancel" type="button" onClick={()=>setEditing(false)} disabled={saving}>Cancel</button></div>
 </div>}
    </section>
    <section className="settings-section">
      <button type="button" className="settings-section-trigger" aria-expanded={privacySettingsOpen} aria-controls="privacy-settings-content" onClick={()=>{if(privacySettingsOpen){setPrivacySettingsOpen(false);setEditing(true);}else{setEditing(false);void openPrivacySettings();}}}>
        <span><span className="settings-section-icon" aria-hidden="true">♧</span>Privacy Settings</span><span className="settings-chevron" aria-hidden="true">›</span>
      </button>
      {privacySettingsOpen&&<div className="settings-section-content" id="privacy-settings-content"><style>{`{`${profilePremiumStyles}\n.edit-profile-card{min-width:0;box-sizing:border-box;padding:18px;border:1px solid rgba(148,183,220,.32);border-radius:20px;background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(242,249,255,.91));box-shadow:0 12px 30px rgba(37,99,235,.075),inset 0 1px 0 #fff;backdrop-filter:blur(13px)}.edit-profile-card h2{margin:0 0 14px;font-size:21px;font-weight:900;color:#111827}.privacy-setting{padding:13px 0;border-top:1px solid #E5E7EB}.privacy-setting label{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:750;color:#111827}.privacy-setting p{margin:5px 0 0;color:#6B7280;font-size:12px;line-height:1.5}.tag-privacy-control{position:relative;margin-top:8px}.tag-privacy-trigger{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:46px;padding:10px 13px;border:1px solid #D1D5DB;border-radius:12px;background:#FFFFFF;color:#111827;font:inherit;font-size:13px;font-weight:750;text-align:left;box-shadow:0 1px 3px rgba(17,24,39,.04);cursor:pointer}.tag-privacy-trigger:focus-visible{outline:3px solid rgba(37,99,235,.18);border-color:#2563EB}.tag-privacy-chevron{color:#6B7280;font-size:15px;transition:transform .18s ease}.tag-privacy-trigger[aria-expanded=true] .tag-privacy-chevron{transform:rotate(180deg)}.tag-privacy-options{position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:30;display:grid;gap:3px;padding:6px;border:1px solid #E5E7EB;border-radius:14px;background:#FFFFFF;box-shadow:0 12px 30px rgba(17,24,39,.14)}.tag-privacy-option{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:42px;padding:9px 11px;border:0;border-radius:9px;background:#FFFFFF;color:#374151;font:inherit;font-size:13px;text-align:left;cursor:pointer}.tag-privacy-option:hover{background:#F8F9FA}.tag-privacy-option[aria-selected=true]{background:#EFF6FF;color:#1D4ED8;font-weight:800}.tag-privacy-option-check{color:#2563EB;font-weight:900}.edit-profile-card .edit-profile-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}.edit-profile-card .edit-profile-actions button{border:1px solid transparent;border-radius:999px;padding:8px 14px;font-weight:800;cursor:pointer}.edit-profile-card .edit-save{background:#2563EB;color:#FFFFFF}.edit-profile-card .edit-save:disabled{opacity:.55;cursor:default}`}`}</style>
   <button type="button" className="edit-cancel" onClick={()=>{setPrivacySettingsOpen(false);setEditing(true);}} style={{minHeight:38,marginBottom:12,border:'1px solid #E5E7EB',borderRadius:999,padding:'7px 13px',background:'#F8F9FA',color:'#1D4ED8',fontWeight:800}}>← Back to Edit Profile</button>
   <h2>Privacy Settings</h2>
   {privacyLoading?<p>Loading privacy settings…</p>:<>
    <section className="privacy-setting">
      <strong style={{display:'block',fontSize:14,fontWeight:850,color:'#111827'}}>Tag Privacy</strong>
      <p>Choose who is allowed to send you a tag request. Every tag still needs your approval before it appears on your profile.</p>
      <div className="tag-privacy-control">
        <button type="button" className="tag-privacy-trigger" aria-label="Who can tag you" aria-haspopup="listbox" aria-expanded={tagPrivacyMenuOpen} disabled={privacySaving} onClick={()=>setTagPrivacyMenuOpen(open=>!open)}>
          <span>{tagPrivacy==='everyone'?'Everyone — any Work Social member':tagPrivacy==='friends'?'Friends only':tagPrivacy==='followers'?'Followers only':'No one — tagging off'}</span>
          <span className="tag-privacy-chevron" aria-hidden="true">⌄</span>
        </button>
        {tagPrivacyMenuOpen&&<div className="tag-privacy-options" role="listbox" aria-label="Tag privacy options">
          {([{value:'everyone',label:'Everyone — any Work Social member'},{value:'friends',label:'Friends only'},{value:'followers',label:'Followers only'},{value:'off',label:'No one — tagging off'}] as const).map(option=><button key={option.value} type="button" role="option" aria-selected={tagPrivacy===option.value} className="tag-privacy-option" onClick={()=>{setTagPrivacy(option.value);setTagPrivacyMenuOpen(false);}}>
            <span>{option.label}</span>{tagPrivacy===option.value&&<span className="tag-privacy-option-check" aria-hidden="true">✓</span>}
          </button>)}
        </div>}
      </div>
      <p style={{fontSize:11}}>Your choice controls who can request a tag; it does not automatically publish tags.</p>
    </section>
    <section className="privacy-setting">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
        <div style={{minWidth:0,flex:1}}>
          <strong style={{display:'block',fontSize:14,fontWeight:850,color:'#111827'}}>Online Status Privacy</strong>
          <p style={{marginTop:5}}>{showOnlineStatus?'People can see your online status and Last Seen when mutual visibility allows it.':'Your online status and Last Seen are hidden. You also cannot see other people’s status or Last Seen.'}</p>
        </div>
        <button type="button" role="switch" aria-checked={showOnlineStatus} aria-label="Online Status Privacy" disabled={privacySaving} onClick={()=>setShowOnlineStatus(value=>!value)} style={{position:'relative',width:50,height:29,flex:'0 0 50px',padding:3,border:0,borderRadius:999,background:showOnlineStatus?'#2563EB':'#9CA3AF',cursor:privacySaving?'default':'pointer',transition:'background .18s ease'}}>
          <span style={{display:'block',width:23,height:23,borderRadius:'50%',background:'#FFFFFF',boxShadow:'0 1px 3px rgba(0,0,0,.2)',transform:showOnlineStatus?'translateX(21px)':'translateX(0)',transition:'transform .18s ease'}} />
        </button>
      </div>
      <small style={{display:'block',marginTop:7,color:'#6B7280',fontSize:11,fontWeight:750}}>{showOnlineStatus?'ON':'OFF'}</small>
    </section>
    {privacyError&&<p role="alert" style={{color:'#B91C1C',fontSize:12}}>{privacyError}</p>}{privacySaved&&<p role="status" style={{color:'#15803D',fontSize:12}}>Privacy settings saved.</p>}
    <div className="edit-profile-actions"><button className="edit-save" type="button" onClick={()=>void savePrivacySettings()} disabled={privacySaving}>{privacySaving?'Saving…':'Save Privacy Settings'}</button></div>
   </>}
 </div>}
    </section>
  </section>;

 return <section className="premium-profile-panel"><style>{profilePremiumStyles}</style><section className="profile-hero-card"><div className="profile-cover" aria-hidden="true"/><div className="profile-hero-content">{profile.avatar_url?<img className="profile-avatar" src={profile.avatar_url} alt={`${profile.display_name} profile`} width={112} height={112} style={{borderRadius:'50%',objectFit:'cover'}}/>:<div className="profile-fallback-avatar" aria-hidden="true">👤</div>}<h2 className="profile-name">{profile.display_name}</h2>{!isOwner&&<div style={{display:'flex',justifyContent:'center',marginTop:5}}><OnlineStatusLabel status={presence[profileId]}/></div>}<p className="profile-handle">@{profile.username}</p>{socialCounts&&<div className="profile-social-counts" aria-label="Profile social statistics"><span><strong>{socialCounts.followers.toLocaleString()}</strong> Followers</span><span><strong>{socialCounts.following.toLocaleString()}</strong> Following</span></div>}{profile.bio&&<p className="profile-bio">{profile.bio}</p>} {profile.location&&<p className="profile-location">📍 {profile.location}</p>}
 <div className="profile-actions">{isOwner?<><button className="profile-action-button" type="button" onClick={()=>navigate('/friends')}>Friends</button><button className="profile-action-button primary" type="button" onClick={openEditor}>Profile &amp; Privacy Settings</button><button className="profile-action-button danger" type="button" onClick={()=>navigate('/blocked-users')}>🚫 Blocked Users</button></>:<><button className="profile-action-button primary" type="button" onClick={()=>void chatWithProfile()} disabled={busyAction}>💬 Chat with {profile.display_name}</button><button className="profile-action-button" type="button" onClick={()=>void toggleFollow()} disabled={busyAction}>{following?'Following':'Follow'}</button><button className="profile-action-button" type="button" onClick={()=>void sendFriendRequest()} disabled={busyAction||friend}>{friend?'Friends':friendPending?'Request sent':'Add as Friend'}</button><button className="profile-action-button danger" type="button" onClick={()=>setBlockConfirmOpen(true)} disabled={busyAction}>🚫 Block</button></>}</div>{error&&<p className="profile-feedback" role="alert">{error}</p>}{saved&&<p className="profile-feedback" role="status">Profile saved.</p>}</div></section><div className="profile-tabs" role="tablist" aria-label="Profile sections"><button className="profile-tab" type="button" role="tab" id="profile-posts-tab" aria-controls="profile-posts-panel" aria-selected={activeTab==='posts'} tabIndex={activeTab==='posts'?0:-1} onKeyDown={handleProfileTabKeyDown} onClick={()=>setActiveTab('posts')}>Posts</button><button className="profile-tab" type="button" role="tab" id="profile-about-tab" aria-controls="profile-about-panel" aria-selected={activeTab==='about'} tabIndex={activeTab==='about'?0:-1} onKeyDown={handleProfileTabKeyDown} onClick={()=>setActiveTab('about')}>About</button></div>
 {activeTab==='posts'?<section className="profile-feed-wrap" role="tabpanel" id="profile-posts-panel" aria-labelledby="profile-posts-tab"><PostFeed refreshKey={0} profileId={profileId} feedProfileId={profileId} scope="profile"/></section>:<section className="profile-about-card" role="tabpanel" id="profile-about-panel" aria-labelledby="profile-about-tab"><h3>About {profile.display_name}</h3>{profile.bio&&<div className="profile-about-row"><span className="profile-about-icon" aria-hidden="true">✦</span><div className="profile-about-copy"><small>Bio</small><span>{profile.bio}</span></div></div>}{profile.location&&<div className="profile-about-row"><span className="profile-about-icon" aria-hidden="true">⌖</span><div className="profile-about-copy"><small>Location</small><span>{profile.location}</span></div></div>}{profile.website&&<div className="profile-about-row"><span className="profile-about-icon" aria-hidden="true">↗</span><div className="profile-about-copy"><small>Website</small><a href={profile.website} target="_blank" rel="noopener noreferrer">{profile.website}</a></div></div>}<div className="profile-about-row"><span className="profile-about-icon" aria-hidden="true">◷</span><div className="profile-about-copy"><small>Joined Work Social</small><span>{formatJoinedDate(profile.created_at)}</span></div></div>{!profile.bio&&!profile.location&&!profile.website&&<p className="profile-about-empty">No additional profile information has been shared yet.</p>}</section>}{blockConfirmOpen&&<div className="profile-confirm-backdrop" role="presentation" onClick={()=>{if(!busyAction)setBlockConfirmOpen(false);}}><section className="profile-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="profile-block-title" aria-describedby="profile-block-description" onClick={event=>event.stopPropagation()}><span className="profile-confirm-icon" aria-hidden="true">⛨</span><h3 id="profile-block-title">Block {profile.display_name}?</h3><p id="profile-block-description">They will no longer be able to view or interact with you. You can unblock them later from Blocked Users.</p><div className="profile-confirm-actions"><button type="button" className="profile-confirm-cancel" onClick={()=>setBlockConfirmOpen(false)} disabled={busyAction}>Cancel</button><button type="button" className="profile-confirm-block" onClick={()=>void blockProfile()} disabled={busyAction}>{busyAction?'Blocking…':'Block user'}</button></div></section></div>}</section>;
}

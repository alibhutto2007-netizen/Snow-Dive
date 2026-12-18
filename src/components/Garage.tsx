import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Coins } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRadialSoftTexture, createSnowplowTruck } from '../game/models';
import type { PlayerProfile } from '../game/progression';
import {
  VEHICLES,
  canPurchaseVehicle,
  type VehicleId,
  type VehicleSpec,
} from '../game/vehicleSystem';
import { SnowCard, SnowProgress } from './ui/SnowControls';
import { CornerSnowCaps } from './ui/SnowDecor';
import { SnowDialog } from './ui/SnowDialog';
import { SnowScrollArea } from './ui/SnowScrollArea';

interface GarageProps {
  profile: PlayerProfile;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onBuyVehicle: (vehicleId: VehicleId) => void;
  onClose: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const VehiclePreview3D: React.FC<{ vehicle: VehicleSpec }> = ({ vehicle }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const isSw = detectSoftwareWebGL();
    const w = Math.max(260, el.clientWidth || 380);
    const h = Math.max(190, el.clientHeight || 240);

    const renderer = new THREE.WebGLRenderer({ antialias: !isSw, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162947);
    scene.fog = new THREE.Fog(0x162947, 10, 22);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, w / h, 0.5, 45);
    camera.position.set(4.5, 2.75, 4.5);
    camera.lookAt(0, 0.72, -0.05);

    scene.add(new THREE.HemisphereLight(0xbbe1ff, 0x203556, 1.1));
    const key = new THREE.DirectionalLight(0xffdfb0, 1.75);
    key.position.set(5, 8, 5);
    scene.add(key);

    // Snow-dusted turntable plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.65, 0.24, 28),
      new THREE.MeshStandardMaterial({ color: 0x294266, roughness: 0.7 }),
    );
    plinth.position.y = -0.14;
    scene.add(plinth);

    const snowRim = new THREE.Mesh(
      new THREE.CylinderGeometry(2.38, 2.42, 0.06, 28),
      new THREE.MeshStandardMaterial({ color: 0xe6f2ff, roughness: 0.85 }),
    );
    snowRim.position.y = -0.01;
    scene.add(snowRim);

    const shadowTex = createRadialSoftTexture('rgba(8, 16, 28, 0.65)', 'rgba(8, 16, 28, 0)');
    const rig = createSnowplowTruck(shadowTex, vehicle);
    rig.root.rotation.y = Math.PI * 0.2;
    scene.add(rig.root);

    let disposed = false;
    let rafId = 0;
    let lastMs = performance.now();

    const renderFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      rig.root.rotation.y += dt * 0.55;
      renderer.render(scene, camera);
      if (isSw) {
        rafId = window.setTimeout(renderFrame, 90);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderer.render(scene, camera);
    if (isSw) {
      rafId = window.setTimeout(renderFrame, 90);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      renderer.dispose();
      if (renderer.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [vehicle]);

  return (
    <div className="relative">
      <CornerSnowCaps variant="card" />
      <div className="rounded-2xl overflow-hidden border border-sky-200/25 bg-[#162947] shadow-inner">
        <div
          ref={hostRef}
          className="w-full h-52 sm:h-60"
          aria-label={`3D Preview of ${vehicle.name}`}
        />
      </div>
    </div>
  );
};

function StatMeter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-sky-200/80">{label}</span>
        <span className="text-amber-300 font-bold tabular-nums">{value.toFixed(1)}</span>
      </div>
      <SnowProgress
        value={value}
        max={max}
        ariaLabel={label}
        trackClassName="h-2"
        barClassName="bg-gradient-to-r from-sky-300 to-cyan-200"
      />
    </div>
  );
}

const SHORT_VEHICLE_LABELS: Record<VehicleId, string> = {
  frosty_starter: 'Frosty',
  arctic_runner: 'Runner',
  blizzard_beast: 'Blizzard',
  glacier_x: 'Glacier X',
  thunder_plow: 'Thunder',
  snow_titan: 'Titan',
  ice_phantom: 'Phantom',
  arctic_legend: 'Legend',
};

export const Garage: React.FC<GarageProps> = ({
  profile,
  onSelectVehicle,
  onBuyVehicle,
  onClose,
}) => {
  const initialIdx = Math.max(
    0,
    VEHICLES.findIndex((v) => v.id === profile.selectedVehicle),
  );
  const [idx, setIdx] = useState(initialIdx);
  const vehicle = VEHICLES[idx] ?? VEHICLES[0];

  const isOwned = profile.ownedVehicles.includes(vehicle.id);
  const isEquipped = profile.selectedVehicle === vehicle.id;
  const purchaseCheck = canPurchaseVehicle(
    vehicle,
    profile.playerLevel,
    profile.coins,
    profile.ownedVehicles,
  );

  return (
    <SnowDialog
      open={true}
      onClose={onClose}
      title="Snowplow Garage"
      subtitle={`Owned ${profile.ownedVehicles.length} of ${VEHICLES.length} vehicles · Player Lv.${profile.playerLevel}`}
      maxWidthClass="max-w-4xl"
      headerRight={
        <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300 tabular-nums pr-1">
          <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{profile.coins.toLocaleString()}</span>
        </div>
      }
    >
      <SnowScrollArea contentClassName="p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-[1.08fr_1fr] gap-5 items-stretch pt-1">
          {/* Left: Compact 3D Turntable + Controls */}
          <div className="flex flex-col justify-between gap-3">
            <VehiclePreview3D vehicle={vehicle} />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIdx((i) => (i - 1 + VEHICLES.length) % VEHICLES.length)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-sky-950/75 hover:bg-sky-900 text-sky-100 font-bold text-xs border border-sky-200/25 transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Prev</span>
              </button>

              <div className="text-center min-w-0">
                <div className="font-display text-base font-bold text-white truncate">
                  {vehicle.name}
                </div>
                <div className="text-xs font-medium text-sky-200/75 tabular-nums">
                  {idx + 1} of {VEHICLES.length} · Req Lv.{vehicle.requiredPlayerLevel}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIdx((i) => (i + 1) % VEHICLES.length)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-sky-950/75 hover:bg-sky-900 text-sky-100 font-bold text-xs border border-sky-200/25 transition-colors cursor-pointer shrink-0"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* 8-Vehicle Fleet Switcher */}
            <div className="grid grid-cols-4 gap-1.5">
              {VEHICLES.map((v, vIdx) => {
                const owned = profile.ownedVehicles.includes(v.id);
                const selected = vIdx === idx;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setIdx(vIdx)}
                    className={`px-2 py-2 rounded-xl text-xs font-bold truncate border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm'
                        : owned
                          ? 'bg-sky-900/60 text-sky-100 border-sky-200/25 hover:bg-sky-800/75'
                          : 'bg-[#0b1628]/70 text-slate-300/75 border-sky-200/10 hover:bg-sky-950/80'
                    }`}
                  >
                    {SHORT_VEHICLE_LABELS[v.id]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Specs & Purchase / Equip Action */}
          <SnowCard highlighted={isEquipped} className="p-5 pt-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-amber-100">
                  {vehicle.name}
                </h3>
                <span
                  className={`text-xs font-bold whitespace-nowrap shrink-0 tabular-nums ${
                    isEquipped
                      ? 'text-emerald-300'
                      : isOwned
                        ? 'text-sky-300'
                        : 'text-amber-300'
                  }`}
                >
                  {isEquipped
                    ? 'Equipped'
                    : isOwned
                      ? 'Owned'
                      : `${vehicle.price.toLocaleString()} Coins · Lv.${vehicle.requiredPlayerLevel}`}
                </span>
              </div>

              <p className="mt-1.5 text-xs text-sky-100/80 font-medium leading-relaxed">
                {vehicle.description}
              </p>

              <div className="mt-4 space-y-2.5">
                <StatMeter label="Top Speed" value={vehicle.maxSpeed} max={18} />
                <StatMeter label="Blade Width" value={vehicle.bladeHalfWidth * 2} max={5.6} />
                <StatMeter label="Melt Power" value={vehicle.meltPower} max={3.0} />
                <StatMeter label="Coin Magnet" value={vehicle.magnetRadius} max={7.0} />
                <StatMeter label="Boost Tank" value={vehicle.boostCapacity} max={200} />
              </div>
            </div>

            <div className="pt-3 border-t border-sky-200/15">
              {isEquipped ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 rounded-xl bg-emerald-950/60 border border-emerald-300/35 text-emerald-200 font-bold text-sm cursor-default"
                >
                  Currently Selected
                </button>
              ) : isOwned ? (
                <button
                  type="button"
                  onClick={() => onSelectVehicle(vehicle.id)}
                  className="w-full py-3 rounded-xl bg-sky-300 hover:bg-sky-200 text-slate-950 font-extrabold text-sm shadow-[0_3px_0_#0284c7] transition-colors cursor-pointer"
                >
                  Select Vehicle
                </button>
              ) : purchaseCheck.ok ? (
                <button
                  type="button"
                  onClick={() => onBuyVehicle(vehicle.id)}
                  className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-[0_3px_0_#b45309] transition-colors cursor-pointer"
                >
                  Purchase for {vehicle.price.toLocaleString()} Coins
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 rounded-xl bg-[#0b1628]/85 border border-sky-200/15 text-sky-200/75 font-semibold text-xs cursor-not-allowed tabular-nums"
                >
                  {purchaseCheck.reason === 'level'
                    ? `Reach Player Level ${vehicle.requiredPlayerLevel} to Unlock`
                    : `Need ${(vehicle.price - profile.coins).toLocaleString()} more coins (${vehicle.price.toLocaleString()} total)`}
                </button>
              )}
            </div>
          </SnowCard>
        </div>
      </SnowScrollArea>
    </SnowDialog>
  );
};

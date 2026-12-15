import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Minus,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { MAP_LOCATIONS, MapLocation, ZONE_SECTIONS } from './data/locations';
import { ChiwitheeScene, ProjectedLabel } from './scene/ChiwitheeScene';

function formatThaiTime(hours: number): { clock: string; period: string } {
  const h = Math.floor(hours) % 24;
  const m = Math.round((hours - Math.floor(hours)) * 60) % 60;
  const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
  if (hours >= 6 && hours < 9) return { clock, period: 'ยามเช้า' };
  if (hours >= 9 && hours < 16.5) return { clock, period: 'กลางวัน' };
  if (hours >= 16.5 && hours < 19) return { clock, period: 'พลบค่ำ' };
  return { clock, period: 'กลางคืน' };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ChiwitheeScene | null>(null);
  const labelElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;

  const showLabelsRef = useRef<boolean>(showLabels);
  showLabelsRef.current = showLabels;

  // Mount Three.js once in isolated container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new ChiwitheeScene(container, {
      onSelectLocation: (id) => {
        setSelectedId(id);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
      onLabelsUpdate: (labels: ProjectedLabel[]) => {
        const labelsAllowed = showLabelsRef.current;
        for (const item of labels) {
          const el = labelElsRef.current[item.id];
          if (!el) continue;
          if (!labelsAllowed || !item.visible) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
          const isSelected = selectedIdRef.current === item.id;
          const scale = isSelected ? 1.06 : Math.max(0.84, Math.min(1.0, 32 / Math.max(item.distance, 18)));
          el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
          el.style.zIndex = isSelected ? '30' : String(Math.max(10, Math.round(100 - item.distance)));
        }
      },
    });

    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Sync time-of-day slider with 3D scene
  useEffect(() => {
    sceneRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  const handleSelectLocation = (loc: MapLocation) => {
    setSelectedId(loc.id);
    sceneRef.current?.focusLocation(loc);
  };

  const handleOverview = () => {
    setSelectedId(null);
    sceneRef.current?.resetOverview();
  };

  const handleStepLocation = (dir: -1 | 1) => {
    const currentIdx = selectedId ? MAP_LOCATIONS.findIndex((l) => l.id === selectedId) : -1;
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + dir + MAP_LOCATIONS.length) % MAP_LOCATIONS.length;
    handleSelectLocation(MAP_LOCATIONS[nextIdx]);
  };

  const selectedLocation = useMemo(
    () => MAP_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId],
  );

  const isNightUI = timeOfDay >= 18.2 || timeOfDay < 6.0;
  const timeInfo = formatThaiTime(timeOfDay);

  const surfacePanel = isNightUI
    ? 'bg-slate-900/94 text-slate-100 border-slate-700/90'
    : 'bg-white/95 text-slate-900 border-stone-200/90';

  const mutedText = isNightUI ? 'text-slate-400' : 'text-stone-500';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-200">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="แผนที่ชีววิถี 3 มิติ"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/90 text-white p-6">
          <div className="max-w-md text-center space-y-2">
            <h2 className="text-lg font-semibold">กำลังกู้คืนการแสดงผล 3 มิติ</h2>
            <p className="text-sm text-slate-300">
              กรุณารอสักครู่หรือรีเฟรชหน้าเว็บหากภาพไม่กลับมาแสดงผล
            </p>
          </div>
        </div>
      )}

      {/* Floating 3D-Projected Thai Building Labels */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        {MAP_LOCATIONS.map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelElsRef.current[loc.id] = el;
              }}
              type="button"
              onClick={() => handleSelectLocation(loc)}
              style={{
                opacity: 0,
                transform: 'translate3d(-999px, -999px, 0)',
              }}
              className={`fixed top-0 left-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border shadow-md text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                isSelected
                  ? 'bg-emerald-700 text-white border-emerald-500 shadow-lg'
                  : isNightUI
                    ? 'bg-slate-900/95 text-amber-100 border-amber-400/40 hover:bg-slate-800'
                    : 'bg-white/95 text-slate-800 border-stone-300 hover:bg-emerald-50 hover:border-emerald-500'
              }`}
              title={`คลิกเพื่อซูมดู ${loc.name}`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: isSelected ? '#fde047' : loc.accentHex }}
                aria-hidden="true"
              />
              <span>{loc.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Top Compact Header Bar */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-3">
        <div
          className={`pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-xl border shadow-sm transition-colors ${surfacePanel}`}
        >
          <Compass className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
              ชีวถี
            </h1>
            <span className={`hidden sm:inline text-xs ${mutedText} whitespace-nowrap`}>
              · แผนที่ศูนย์การเรียนรู้เศรษฐกิจพอเพียง 3 มิติ
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleOverview}
            className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfacePanel} hover:border-emerald-500`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfacePanel} hover:border-emerald-500`}
            aria-pressed={showLabels}
          >
            {showLabels ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}</span>
          </button>

          <button
            type="button"
            onClick={() => setHudVisible((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfacePanel} hover:border-emerald-500`}
          >
            <span>{hudVisible ? 'ซ่อนแผงควบคุม' : 'แสดงแผงควบคุม'}</span>
          </button>
        </div>
      </header>

      {/* Left-Side Building Navigation Menu */}
      {hudVisible && (
        <aside className="fixed top-16 left-3 bottom-4 z-20 flex flex-col pointer-events-none">
          {!leftOpen ? (
            <button
              type="button"
              onClick={() => setLeftOpen(true)}
              className={`pointer-events-auto flex items-center gap-2 px-3 py-2.5 min-h-[40px] rounded-xl border shadow-md text-xs font-semibold whitespace-nowrap cursor-pointer ${surfacePanel}`}
            >
              <PanelLeftOpen className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>เมนูสถานที่</span>
            </button>
          ) : (
            <nav
              aria-label="เมนูเลือกอาคารและโซน"
              className={`pointer-events-auto w-60 max-h-full flex flex-col rounded-xl border shadow-md overflow-hidden transition-colors ${surfacePanel}`}
            >
              <div
                className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
                  isNightUI ? 'border-slate-800' : 'border-stone-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="font-display text-sm font-semibold whitespace-nowrap">
                    สถานที่ทั้งหมด
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isNightUI ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-stone-100 text-stone-500'
                  }`}
                  aria-label="พับเมนูสถานที่"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto px-2.5 py-2.5 space-y-3">
                <button
                  type="button"
                  onClick={handleOverview}
                  className={`w-full flex items-center justify-between px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedId === null
                      ? 'bg-emerald-700 text-white'
                      : isNightUI
                        ? 'hover:bg-slate-800 text-slate-200'
                        : 'hover:bg-stone-100 text-slate-800'
                  }`}
                >
                  <span className="truncate">ภาพรวมพื้นที่ทั้งหมด</span>
                  <span className="text-[11px] opacity-80">360°</span>
                </button>

                {ZONE_SECTIONS.map((section) => {
                  const items = MAP_LOCATIONS.filter((l) => l.zone === section.key);
                  return (
                    <div key={section.key} className="space-y-1">
                      <div
                        className={`px-2 text-[11px] font-semibold tracking-wide ${mutedText}`}
                      >
                        {section.title}
                      </div>
                      <div className="space-y-0.5">
                        {items.map((loc) => {
                          const active = selectedId === loc.id;
                          return (
                            <button
                              key={loc.id}
                              type="button"
                              onClick={() => handleSelectLocation(loc)}
                              className={`w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[38px] rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                                active
                                  ? 'bg-emerald-700 text-white font-semibold'
                                  : isNightUI
                                    ? 'text-slate-200 hover:bg-slate-800'
                                    : 'text-slate-700 hover:bg-stone-100'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-sm shrink-0"
                                style={{ backgroundColor: active ? '#fde047' : loc.accentHex }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{loc.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </nav>
          )}
        </aside>
      )}

      {/* Right-Side Day/Night Time Slider & Zoom Controls */}
      {hudVisible && (
        <aside className="fixed top-16 right-3 z-20 flex flex-col items-end gap-2.5 pointer-events-none">
          <div
            className={`pointer-events-auto w-48 rounded-xl border shadow-md p-3.5 space-y-3 transition-colors ${surfacePanel}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {isNightUI ? (
                  <Moon className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                )}
                <span className="text-xs font-semibold whitespace-nowrap">เวลาในฉาก</span>
              </div>
              <span className="text-xs font-semibold tabular-nums whitespace-nowrap">
                {timeInfo.clock}
              </span>
            </div>

            <div className="space-y-1.5">
              <input
                type="range"
                min={5.5}
                max={23.5}
                step={0.25}
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                aria-label="ปรับเวลากลางวันและกลางคืน"
                className="time-slider w-full h-2 rounded-lg"
                style={{
                  background:
                    'linear-gradient(90deg, #f97316 0%, #38bdf8 30%, #fbbf24 68%, #1e293b 100%)',
                }}
              />
              <div className={`flex justify-between text-[11px] ${mutedText}`}>
                <span>เช้า</span>
                <span>{timeInfo.period}</span>
                <span>กลางคืน</span>
              </div>
            </div>

            {/* Quick Presets */}
            <div
              className={`grid grid-cols-3 gap-1 p-1 rounded-lg ${
                isNightUI ? 'bg-slate-800' : 'bg-stone-100'
              }`}
            >
              <button
                type="button"
                onClick={() => setTimeOfDay(11.0)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  timeOfDay >= 8 && timeOfDay < 16.5
                    ? isNightUI
                      ? 'bg-slate-700 text-white'
                      : 'bg-white text-slate-900 shadow-xs'
                    : mutedText
                }`}
              >
                <Sunrise className="w-3 h-3" aria-hidden="true" />
                <span>กลางวัน</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeOfDay(17.75)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  timeOfDay >= 16.5 && timeOfDay < 19
                    ? isNightUI
                      ? 'bg-slate-700 text-white'
                      : 'bg-white text-slate-900 shadow-xs'
                    : mutedText
                }`}
              >
                <Sunset className="w-3 h-3" aria-hidden="true" />
                <span>เย็น</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeOfDay(21.0)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  timeOfDay >= 19 || timeOfDay < 6
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : mutedText
                }`}
              >
                <Moon className="w-3 h-3" aria-hidden="true" />
                <span>กลางคืน</span>
              </button>
            </div>
          </div>

          {/* Camera Zoom Helper Buttons */}
          <div
            className={`pointer-events-auto flex items-center gap-1 p-1 rounded-xl border shadow-sm ${surfacePanel}`}
          >
            <button
              type="button"
              onClick={() => sceneRef.current?.zoomStep(0.8)}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isNightUI ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
              }`}
              title="ซูมเข้า"
              aria-label="ซูมเข้า"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => sceneRef.current?.zoomStep(1.25)}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isNightUI ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
              }`}
              title="ซูมออก"
              aria-label="ซูมออก"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Selected Building Info Strip (Bottom-Center) */}
      {selectedLocation && (
        <section
          aria-label="รายละเอียดสถานที่ที่เลือก"
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(520px,92vw)] rounded-xl border shadow-lg p-4 transition-colors ${surfacePanel}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className={`text-xs font-medium ${mutedText}`}>
                {selectedLocation.zoneLabel} · จุดเรียนรู้ชีวถี
              </div>
              <h2 className="font-display text-base font-bold truncate">
                {selectedLocation.name}
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleStepLocation(-1)}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isNightUI ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
                }`}
                aria-label="สถานที่ก่อนหน้า"
                title="สถานที่ก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStepLocation(1)}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isNightUI ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
                }`}
                aria-label="สถานที่ถัดไป"
                title="สถานที่ถัดไป"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isNightUI ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
                }`}
                aria-label="ปิดรายละเอียด"
                title="ปิดรายละเอียด"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className={`mt-1.5 text-xs leading-relaxed ${isNightUI ? 'text-slate-300' : 'text-stone-600'}`}>
            {selectedLocation.description}
          </p>

          <div className={`mt-2.5 pt-2 border-t text-[11px] flex flex-wrap items-center gap-x-2 gap-y-1 ${
            isNightUI ? 'border-slate-800 text-emerald-300' : 'border-stone-200 text-emerald-700'
          }`}>
            {selectedLocation.highlights.map((item, idx) => (
              <span key={item} className="whitespace-nowrap">
                {idx > 0 && <span className={`mr-2 ${mutedText}`}>·</span>}
                {item}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Subtle Controls Hint when no building is selected */}
      {!selectedLocation && hudVisible && (
        <div
          className={`pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 rounded-lg border text-[11px] whitespace-nowrap ${surfacePanel}`}
        >
          ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกป้ายชื่อหรืออาคารเพื่อเข้าไปชมใกล้ๆ
        </div>
      )}
    </div>
  );
}

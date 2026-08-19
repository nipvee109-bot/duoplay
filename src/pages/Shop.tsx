import React, { useState, useEffect } from 'react';
import { shopService, ShopItem, SHOP_CATALOG } from '../services/shopService';
import { economyService } from '../services/economyService';
import { inventoryService, CosmeticCategory } from '../services/inventoryService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  ShoppingBag,
  Coins,
  Sparkles,
  Check,
  Crown,
  Shield,
  Layers
} from 'lucide-react';

export function Shop() {
  const [coins, setCoins] = useState(() => economyService.getBalance());
  const [inventory, setInventory] = useState<string[]>(() => inventoryService.getInventory());
  const [equipped, setEquipped] = useState(() => inventoryService.getEquipped());
  const [selectedCat, setSelectedCat] = useState<'all' | CosmeticCategory>('all');

  useEffect(() => {
    const handleCoinUpdate = () => setCoins(economyService.getBalance());
    const handleInvUpdate = () => setInventory(inventoryService.getInventory());
    const handleEquipUpdate = () => setEquipped(inventoryService.getEquipped());

    window.addEventListener('duoplay_coins_updated', handleCoinUpdate);
    window.addEventListener('duoplay_inventory_updated', handleInvUpdate);
    window.addEventListener('duoplay_equipped_updated', handleEquipUpdate);

    return () => {
      window.removeEventListener('duoplay_coins_updated', handleCoinUpdate);
      window.removeEventListener('duoplay_inventory_updated', handleInvUpdate);
      window.removeEventListener('duoplay_equipped_updated', handleEquipUpdate);
    };
  }, []);

  const filteredItems = SHOP_CATALOG.filter((item) => {
    if (selectedCat === 'all') return true;
    return item.category === selectedCat;
  });

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'legendary':
        return <span className="text-[10px] font-black text-amber-600 bg-amber-100 px-2 py-0.5 rounded-md uppercase">Legendary</span>;
      case 'epic':
        return <span className="text-[10px] font-black text-purple-600 bg-purple-100 px-2 py-0.5 rounded-md uppercase">Epic</span>;
      case 'rare':
        return <span className="text-[10px] font-black text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-md uppercase">Rare</span>;
      default:
        return <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md uppercase">Common</span>;
    }
  };

  const handleBuy = (item: ShopItem) => {
    shopService.purchaseItem(item.id);
  };

  const handleEquipToggle = (item: ShopItem) => {
    const isCurrentlyEquipped = equipped[item.category] === item.id;
    if (isCurrentlyEquipped) {
      inventoryService.unequipItem(item.category);
    } else {
      inventoryService.equipItem(item.category, item.id);
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-5xl mx-auto w-full">
      {/* Top Banner */}
      <div className="w-full bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl mb-6 relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-left">
          <span className="text-[11px] font-black text-amber-300 bg-amber-400/20 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1.5 mb-2">
            <Sparkles className="w-3.5 h-3.5" /> COSMETIC SHOP
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mb-1">ร้านค้าไอเทมตกแต่ง 🎨</h1>
          <p className="text-xs sm:text-sm text-indigo-200 max-w-md">
            ปรับแต่งอวตาร กรอบรูป และสีชื่อให้โดดเด่นในทุกห้องเกม (ไม่มีไอเทมโกง เล่นด้วยฝีมือล้วนๆ)
          </p>
        </div>

        {/* Coin Balance Card */}
        <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/20 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-400/20 flex items-center justify-center text-xl">
            🪙
          </div>
          <div>
            <span className="text-[10px] text-indigo-200 font-bold block">เหรียญของคุณ</span>
            <strong className="text-xl font-black text-amber-300">{coins} Coins</strong>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-2 mb-6 scrollbar-none">
        {[
          { id: 'all', label: 'ทั้งหมด' },
          { id: 'avatar', label: '🐱 อวตารพิเศษ' },
          { id: 'frame', label: '🖼️ กรอบรูปอวตาร' },
          { id: 'name_color', label: '✨ สีชื่อในแชท' },
          { id: 'badge', label: '👑 ตราโปรไฟล์' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              sound.playClick();
              setSelectedCat(tab.id as any);
            }}
            className={`px-4 py-2 rounded-2xl text-xs font-black shrink-0 transition-all cursor-pointer ${
              selectedCat === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full">
        {filteredItems.map((item) => {
          const isOwned = inventory.includes(item.id);
          const isEquipped = equipped[item.category] === item.id;

          return (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  {getRarityBadge(item.rarity)}
                  {isOwned && (
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" /> มีแล้ว
                    </span>
                  )}
                </div>

                <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-4xl shadow-inner relative">
                  {item.icon}
                  {isEquipped && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[10px] font-black shadow-xs">
                      ✓
                    </span>
                  )}
                </div>

                <h3 className="font-black text-slate-800 text-sm mb-1 text-center">{item.name}</h3>
                <p className="text-xs text-slate-400 text-center line-clamp-2 mb-4 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-slate-50">
                {isOwned ? (
                  <Button
                    onClick={() => handleEquipToggle(item)}
                    variant={isEquipped ? 'outline' : 'primary'}
                    size="sm"
                    className="w-full text-xs font-black rounded-xl py-2"
                  >
                    {isEquipped ? 'ถอดออก' : 'สวมใส่ ✨'}
                  </Button>
                ) : (
                  <Button
                    onClick={() => handleBuy(item)}
                    size="sm"
                    disabled={coins < item.price}
                    className="w-full text-xs font-black rounded-xl py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center gap-1"
                  >
                    🪙 {item.price} Coins
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

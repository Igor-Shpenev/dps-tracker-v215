"use client";

import { useState } from "react";
import { Card } from './ui/card';
import { Button } from './ui/button';

interface ColorPickerProps {
  label: string;
  currentColor: string;
  onColorChange: (color: string) => void;
  icon?: string;
}

const predefinedColors = [
  '#dc2626', // red-600
  '#ea580c', // orange-600
  '#d97706', // amber-600
  '#ca8a04', // yellow-600
  '#65a30d', // lime-600
  '#16a34a', // green-600
  '#059669', // emerald-600
  '#0d9488', // teal-600
  '#0891b2', // cyan-600
  '#0284c7', // sky-600
  '#2563eb', // blue-600
  '#1d4ed8', // blue-700
  '#4f46e5', // indigo-600
  '#7c3aed', // violet-600
  '#9333ea', // purple-600
  '#c026d3', // fuchsia-600
  '#db2777', // pink-600
  '#e11d48', // rose-600
  '#374151', // gray-700
  '#1f2937', // gray-800
];

export function ColorPicker({ label, currentColor, onColorChange, icon }: ColorPickerProps) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon && <span className="text-sm">{icon}</span>}
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowPicker(!showPicker)}
          className="flex items-center gap-2 h-8"
        >
          <div
            className="w-4 h-4 rounded border border-border"
            style={{ backgroundColor: currentColor }}
          />
          <span className="text-xs">{currentColor}</span>
        </Button>
      </div>

      {showPicker && (
        <Card className="p-3 border border-border">
          <div className="grid grid-cols-5 gap-2">
            {predefinedColors.map((color) => (
              <button
                key={color}
                onClick={() => {
                  onColorChange(color);
                  setShowPicker(false);
                }}
                className={`w-8 h-8 rounded border-2 transition-all duration-200 hover:scale-110 ${
                  currentColor === color
                    ? 'border-primary ring-2 ring-primary/30'
                    : 'border-border hover:border-primary/50'
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-border">
            <label className="text-xs text-muted-foreground">Или введите HEX:</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={currentColor}
                onChange={(e) => {
                  const value = e.target.value;
                  if (/^#[0-9A-Fa-f]{0,6}$/.test(value)) {
                    onColorChange(value);
                  }
                }}
                className="flex-1 px-2 py-1 text-xs bg-background border border-border rounded"
                placeholder="#FF0000"
                maxLength={7}
              />
              <input
                type="color"
                value={currentColor}
                onChange={(e) => onColorChange(e.target.value)}
                className="w-8 h-7 border border-border rounded cursor-pointer"
              />
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

import React from 'react';
import { MedDraLicense } from '@/types';
import { Badge, LogOut, RefreshCw } from 'lucide-react';

interface Props {
  license: MedDraLicense | null;
  onDisconnect: () => void;
  onSwitch: () => void;
}

export const WorkspaceHeader: React.FC<Props> = ({ license, onDisconnect, onSwitch }) => {
  return (
    <header className="flex items-center justify-between px-6 py-3 bg-gray-800 text-white">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-bold">MedDRA Report Analyzer</h1>

        {license && (
          <div className="flex items-center space-x-2 bg-gray-700 px-3 py-1 rounded">
            <Badge className="bg-green-600 hover:bg-green-700">
              {license.subscriberId}
            </Badge>
            <Badge className="border-gray-500">
              {license.version}
            </Badge>
            {license.connectionType !== 'demo' && (
              <Badge className="bg-blue-600 hover:bg-blue-700 cursor-pointer">
                <RefreshCw className="w-3 h-3 mr-1" />
                Switch
              </Badge>
            )}
          </div>
        )}
      </div>

      {license && (
        <div className="flex items-center space-x-2">
          <button
            onClick={onSwitch}
            className="flex items-center space-x-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Disconnect</span>
          </button>
          <button
            onClick={onDisconnect}
            className="flex items-center space-x-1 px-3 py-1 bg-red-600 hover:bg-red-700 rounded transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </header>
  );
};
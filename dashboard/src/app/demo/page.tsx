import { 
  RiskChip, 
  CompactRiskChip, 
  GlowingRiskChip, 
  LargeRiskChip, 
  RiskBadge,
  RiskLevel 
} from '../../components/RiskChip';

export default function RiskChipDemo() {
  const riskLevels: RiskLevel[] = ['green', 'yellow', 'red'];

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Risk Chip Component Demo</h1>
          
          {/* Basic Risk Chips */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Basic Risk Chips</h2>
            <div className="flex flex-wrap gap-4">
              {riskLevels.map(level => (
                <RiskChip key={level} level={level} />
              ))}
            </div>
          </section>

          {/* Size Variations */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Size Variations</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Small</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <RiskChip key={level} level={level} size="sm" />
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Medium (Default)</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <RiskChip key={level} level={level} size="md" />
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Large</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <RiskChip key={level} level={level} size="lg" />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Glow Variations */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Glow Effects</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">With Glow (Default)</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <RiskChip key={level} level={level} showGlow={true} />
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Without Glow</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <RiskChip key={level} level={level} showGlow={false} />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Preset Variants */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Preset Variants</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Compact Chips</h3>
                <div className="flex flex-wrap gap-2">
                  {riskLevels.map(level => (
                    <CompactRiskChip key={level} level={level} />
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Glowing Chips</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <GlowingRiskChip key={level} level={level} />
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Large Chips</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <LargeRiskChip key={level} level={level} />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Badge Variants */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Badge Variants</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Simple Badges</h3>
                <div className="flex flex-wrap gap-3">
                  {riskLevels.map(level => (
                    <RiskBadge key={level} level={level} />
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Badges with Count</h3>
                <div className="flex flex-wrap gap-3">
                  <RiskBadge level="green" count={24} />
                  <RiskBadge level="yellow" count={7} />
                  <RiskBadge level="red" count={3} />
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-2">Small Badges with Count</h3>
                <div className="flex flex-wrap gap-2">
                  <RiskBadge level="green" count={156} size="sm" />
                  <RiskBadge level="yellow" count={23} size="sm" />
                  <RiskBadge level="red" count={8} size="sm" />
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Demo */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Interactive Demo</h2>
            <div className="bg-gray-50 p-6 rounded-lg">
              <p className="text-sm text-gray-600 mb-4">
                These chips are fully accessible with keyboard navigation. Try tabbing through them:
              </p>
              <div className="flex flex-wrap gap-3">
                <RiskChip level="green" className="focus:ring-2 focus:ring-green-400" />
                <RiskChip level="yellow" className="focus:ring-2 focus:ring-yellow-400" />
                <RiskChip level="red" className="focus:ring-2 focus:ring-red-400" />
              </div>
            </div>
          </section>

          {/* Usage in Context */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Usage in Context</h2>
            <div className="space-y-4">
              {/* Table Row Example */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-600 mb-2">Table Row Context</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Suspicious Email Analysis</div>
                    <div className="text-sm text-gray-500">https://phishing-site.example.com</div>
                  </div>
                  <CompactRiskChip level="red" />
                </div>
              </div>

              {/* Card Header Example */}
              <div className="bg-white border border-gray-200 rounded-lg">
                <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-lg font-medium">Security Analysis Report</h3>
                  <GlowingRiskChip level="yellow" />
                </div>
                <div className="p-4 text-sm text-gray-600">
                  This analysis detected medium-risk indicators...
                </div>
              </div>

              {/* Dashboard KPI Example */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-sm font-medium text-gray-600 mb-2">High Risk Threats</h3>
                <div className="flex items-center gap-3">
                  <div className="text-3xl font-bold text-gray-900">12</div>
                  <RiskBadge level="red" count={12} size="lg" />
                </div>
              </div>
            </div>
          </section>

          {/* Accessibility Info */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Accessibility Features</h2>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <ul className="space-y-2 text-sm text-blue-800">
                <li>• <strong>ARIA Labels:</strong> Each chip includes descriptive aria-label attributes</li>
                <li>• <strong>Keyboard Navigation:</strong> Fully focusable with tab navigation</li>
                <li>• <strong>Screen Reader Support:</strong> Semantic role="status" for dynamic content</li>
                <li>• <strong>Color + Icons:</strong> Information conveyed through both color and iconography</li>
                <li>• <strong>Focus States:</strong> Clear focus indicators for keyboard users</li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
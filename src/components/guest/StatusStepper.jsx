import { Check, Clock, ChefHat, PartyPopper, XCircle } from 'lucide-react';

const STEPS = [
  { key: 'pending', label: 'Čeka potvrdu', icon: Clock },
  { key: 'confirmed', label: 'Potvrđeno', icon: Check },
  { key: 'preparing', label: 'Priprema se', icon: ChefHat },
  { key: 'completed', label: 'Spremno!', icon: PartyPopper }
];

const STATUS_MESSAGES = {
  pending: 'Čeka se potvrda konobara...',
  confirmed: 'Konobar je potvrdio narudžbinu!',
  preparing: 'Vaša narudžbina se priprema...',
  completed: 'Spremno! Prijatno!',
  cancelled: 'Narudžbina je otkazana'
};

/**
 * Horizontalni stepper za prikaz statusa narudžbine
 */
const StatusStepper = ({ status }) => {
  // Ako je otkazano, prikaži poseban prikaz
  if (status === 'cancelled') {
    return (
      <div className="flex flex-col items-center gap-3 py-4">
        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
          <XCircle className="w-8 h-8 text-red-500" />
        </div>
        <p className="text-red-500 font-medium">{STATUS_MESSAGES.cancelled}</p>
      </div>
    );
  }

  const currentStepIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="w-full">
      {/* Stepper */}
      <div className="flex items-center justify-between mb-4">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;
          const isPending = index > currentStepIndex;
          const Icon = step.icon;

          return (
            <div key={step.key} className="flex items-center flex-1">
              {/* Step circle */}
              <div className="flex flex-col items-center">
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300
                    ${isCompleted ? 'bg-orange-500 text-white' : ''}
                    ${isCurrent ? 'bg-orange-500 text-white animate-pulse shadow-lg shadow-orange-500/50' : ''}
                    ${isPending ? 'bg-white/10 text-gray-500 border border-white/20' : ''}
                  `}
                >
                  <Icon className="w-5 h-5" />
                </div>
                {/* Label */}
                <span
                  className={`
                    text-xs mt-2 text-center whitespace-nowrap
                    ${isCurrent ? 'text-orange-500 font-medium' : 'text-gray-500'}
                  `}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector line */}
              {index < STEPS.length - 1 && (
                <div
                  className={`
                    flex-1 h-0.5 mx-2 transition-all duration-300
                    ${index < currentStepIndex ? 'bg-orange-500' : 'bg-white/10'}
                  `}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Current status message */}
      <div className="text-center">
        <p className="text-white font-medium animate-pulse">{STATUS_MESSAGES[status]}</p>
      </div>
    </div>
  );
};

export default StatusStepper;

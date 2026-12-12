import { memo, type CSSProperties } from 'react'
import type { WeatherKind } from './weather'
import './WeatherEffect.css'

type WeatherEffectProps = {
  kind: WeatherKind | null
}

function getRainStyle(index: number): CSSProperties {
  return {
    left: `${(index * 53 + 7) % 100}%`,
    height: `${18 + (index * 29) % 46}px`,
    width: `${1 + (index % 3) * 0.4}px`,
    opacity: 0.18 + ((index * 17) % 65) / 100,
    animationDuration: `${0.65 + ((index * 23) % 130) / 100}s`,
    animationDelay: `-${((index * 11) % 200) / 100}s`,
  }
}

function getSnowStyle(index: number): CSSProperties {
  const size = 2 + (index * 11) % 8
  return {
    left: `${(index * 47 + 13) % 100}%`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: 0.3 + ((index * 19) % 70) / 100,
    animationDuration: `${7 + (index * 13) % 100 / 10}s`,
    animationDelay: `-${(index * 17) % 140 / 10}s`,
  }
}

function WeatherEffect({ kind }: WeatherEffectProps) {
  const scene = kind ?? 'neutral'
  const hasRain = kind === 'rain' || kind === 'storm'
  const rain = hasRain ? Array.from({ length: 180 }, (_, index) => index) : []
  const splashes = hasRain ? Array.from({ length: 48 }, (_, index) => index) : []
  const snow = kind === 'snow' ? Array.from({ length: 130 }, (_, index) => index) : []
  const clouds = kind === 'cloudy' ? Array.from({ length: 9 }, (_, index) => index) : []
  const fogBanks = kind === 'fog' ? Array.from({ length: 7 }, (_, index) => index) : []

  return (
    <div className={`weather-effect weather-effect--${scene}`} aria-hidden="true">
      <div className="weather-effects" key={scene}>
        {hasRain && (
          <div className="rain-layer">
            {rain.map((index) => (
              <span className="rain-streak" style={getRainStyle(index)} key={`rain-${index}`} />
            ))}
            {splashes.map((index) => (
              <span
                className="rain-splash"
                style={{
                  left: `${(index * 71 + 3) % 100}%`,
                  animationDelay: `-${(index * 13) % 28 / 10}s`,
                  animationDuration: `${0.7 + (index % 7) / 10}s`,
                }}
                key={`splash-${index}`}
              />
            ))}
          </div>
        )}

        {kind === 'storm' && (
          <div className="lightning-layer">
            <span className="lightning-flash" />
            <span className="lightning-bolt lightning-bolt-one" />
            <span className="lightning-bolt lightning-bolt-two" />
          </div>
        )}

        {kind === 'snow' && (
          <div className="snow-layer">
            {snow.map((index) => (
              <span className="snow-flake" style={getSnowStyle(index)} key={`snow-${index}`} />
            ))}
          </div>
        )}

        {kind === 'sunny' && (
          <div className="sun-layer">
            <span className="sun-rays" />
            <span className="sun-aura" />
            <span className="sun-disc" />
          </div>
        )}

        {kind === 'cloudy' && (
          <div className="cloud-layer">
            {clouds.map((index) => (
              <span
                className={`weather-cloud weather-cloud-${index % 3}`}
                style={{
                  top: `${8 + (index * 29) % 78}vh`,
                  left: `${-35 + (index * 41) % 120}%`,
                  width: `${170 + (index * 47) % 230}px`,
                  height: `${44 + (index * 13) % 42}px`,
                  opacity: 0.22 + (index % 4) * 0.1,
                  animationDuration: `${54 + (index % 5) * 13}s`,
                  animationDelay: `-${(index * 19) % 60}s`,
                }}
                key={`cloud-${index}`}
              />
            ))}
          </div>
        )}

        {kind === 'fog' && (
          <div className="fog-layer">
            {fogBanks.map((index) => (
              <span
                className="fog-bank"
                style={{
                  top: `${12 + index * 12}vh`,
                  animationDuration: `${22 + index * 5}s`,
                  animationDelay: `-${index * 3}s`,
                  opacity: 0.12 + (index % 3) * 0.06,
                }}
                key={`fog-${index}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// CSS animations need no timers; removing this component removes every animation layer.
export default memo(WeatherEffect)

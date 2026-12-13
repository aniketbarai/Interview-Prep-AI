import React from 'react'

const sizeConfig = {
  sm: {
    container: 'w-8 h-8 text-sm',
    image: 'w-8 h-8',
  },
  md: {
    container: 'w-11 h-11 text-base',
    image: 'w-11 h-11',
  },
  lg: {
    container: 'w-14 h-14 text-xl',
    image: 'w-14 h-14',
  },
}

// Each entry is [light, dark]: the light pastels pair with white initials on a
// bright page, the deeper tints keep the same hue legible on a dark one.
const gradients = [
  ['from-[#E6F4FF] via-[#DCEBFF] to-[#C9E0FF]', 'dark:from-[#1d4ed8] dark:via-[#1e40af] dark:to-[#1e3a8a]'],
  ['from-[#FFF4E6] via-[#FFE8CF] to-[#FFDCB7]', 'dark:from-[#b45309] dark:via-[#92400e] dark:to-[#78350f]'],
  ['from-[#EAF8F1] via-[#DDF0E5] to-[#D0E9D9]', 'dark:from-[#0f766e] dark:via-[#115e59] dark:to-[#134e4a]'],
  ['from-[#F7E8FF] via-[#EDD9FF] to-[#E1C9FF]', 'dark:from-[#7e22ce] dark:via-[#6b21a8] dark:to-[#581c87]'],
  ['from-[#FEEFF1] via-[#FDD8DD] to-[#FDC0C9]', 'dark:from-[#be123c] dark:via-[#9f1239] dark:to-[#881337]'],
  ['from-[#E8F1FF] via-[#D8E2FF] to-[#C7D3FF]', 'dark:from-[#4338ca] dark:via-[#3730a3] dark:to-[#312e81]'],
]

const getInitials = (name) => {
  if (!name) return ''
  const parts = name
    .trim()
    .split(' ')
    .filter(Boolean)

  if (!parts.length) return ''

  if (parts.length === 1) {
    return parts[0][0].toUpperCase()
  }

  const firstInitial = parts[0][0]
  const lastInitial = parts[parts.length - 1][0]
  return `${firstInitial}${lastInitial}`.toUpperCase()
}

const getGradient = (name) => {
  if (!name) return gradients[0]
  const hash = Array.from(name.toLowerCase()).reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return gradients[hash % gradients.length]
}

const Avatar = ({ name = '', image = '', size = 'md', className = '' }) => {
  const initials = getInitials(name)
  const [gradientLight, gradientDark] = getGradient(name)
  const config = sizeConfig[size] || sizeConfig.md
  const hasImage = typeof image === 'string' && image.trim().length > 0

  return hasImage ? (
    <img
      src={image}
      alt={name || 'Avatar'}
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      className={`rounded-full object-cover ${config.image} ${className} shadow-sm ring-1 ring-app-line transition-transform duration-200 ease-in-out hover:scale-105`}
    />
  ) : (
    <div
      className={`flex items-center justify-center rounded-full ${config.container} bg-linear-to-br ${gradientLight} ${gradientDark} font-semibold text-white shadow-sm transition-transform duration-200 ease-in-out hover:scale-105 dark:ring-1 dark:ring-white/10 ${className}`}
    >
      {initials || 'U'}
    </div>
  )
}

export default Avatar

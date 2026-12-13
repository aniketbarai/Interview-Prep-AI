import React, { useState } from 'react'
import { FaRegEye, FaRegEyeSlash } from "react-icons/fa6"
const Input = ({
    value,onChange,
    label,placeholder,type
}) => {
    const [showPassword, setShowPassword] = useState(false)
    const toggleShowPassword = () => {
        setShowPassword(!showPassword)
    }
  return (
    <div className="">
        <label className='text-[13px] text-app-body-strong'>{label}</label>
        <div className="input-box rounded-xl border border-app-line bg-app-surface px-3 py-2.5 transition-colors focus-within:border-app-accent">
            <input 
            type={
            type == "password" ? (showPassword ? "text" : "password") : type 
            }
            placeholder={placeholder}
            className='w-full bg-transparent text-app-heading outline-none placeholder:text-app-subtle'
            value={value}
            onChange={(e)=> onChange(e)}
             />
             {type === "password" && (
                <>
                {showPassword ? (
                    <FaRegEye 
                        size={22}
                        className='cursor-pointer text-app-accent'
                        onClick={() => toggleShowPassword()}
                    />
                ):(
                    <FaRegEyeSlash 
                        size={22}
                        className='cursor-pointer text-app-muted hover:text-app-body-strong'
                        onClick={() => toggleShowPassword()}
                    />
                )}
                </>
             )}
        </div>
    </div>
  )
}

export default Input

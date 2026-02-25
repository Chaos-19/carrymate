/**
 * Validation utilities for CarryMate forms
 * Provides reusable validation functions with user-friendly error messages
 */

// Airport code: exactly 3 uppercase letters
export function validateAirportCode(code: string): string | null {
    if (!code) return 'Airport code is required';
    if (!/^[A-Za-z]{3}$/.test(code)) return 'Airport code must be exactly 3 letters (e.g. JFK)';
    return null;
}

// Date validations
export function validateFutureDate(date: string, label: string = 'Date'): string | null {
    if (!date) return `${label} is required`;
    const d = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d < today) return `${label} cannot be in the past`;
    return null;
}

export function validateDateRange(departure: string, arrival: string): string | null {
    if (!departure || !arrival) return null; // individual field validators handle empty
    if (new Date(departure) > new Date(arrival)) {
        return 'Arrival date must be on or after departure date';
    }
    return null;
}

// Weight/price: positive number with reasonable limits
export function validatePositiveNumber(
    value: string | number,
    label: string,
    options?: { min?: number; max?: number; maxDecimals?: number },
): string | null {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return `${label} must be a number`;
    if (num <= 0) return `${label} must be greater than 0`;
    if (options?.min !== undefined && num < options.min)
        return `${label} must be at least ${options.min}`;
    if (options?.max !== undefined && num > options.max)
        return `${label} cannot exceed ${options.max}`;
    if (options?.maxDecimals !== undefined) {
        const parts = String(value).split('.');
        if (parts[1] && parts[1].length > options.maxDecimals) {
            return `${label} can have at most ${options.maxDecimals} decimal places`;
        }
    }
    return null;
}

// Phone number: optional but if provided, must be reasonable
export function validatePhone(phone: string): string | null {
    if (!phone) return null; // optional
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    if (!/^\+?\d{7,15}$/.test(cleaned)) {
        return 'Please enter a valid phone number (7-15 digits)';
    }
    return null;
}

// Name: reasonable length
export function validateName(name: string, label: string = 'Name'): string | null {
    if (!name || !name.trim()) return `${label} is required`;
    if (name.trim().length < 2) return `${label} must be at least 2 characters`;
    if (name.trim().length > 50) return `${label} cannot exceed 50 characters`;
    return null;
}

// Password strength
export function validatePassword(password: string): string | null {
    if (!password) return 'Password is required';
    if (password.length < 6) return 'Password must be at least 6 characters';
    return null;
}

// Map Supabase auth errors to friendly messages
export function friendlyAuthError(message: string): string {
    const errorMap: Record<string, string> = {
        'Invalid login credentials': 'Incorrect email or password. Please try again.',
        'Email not confirmed': 'Please verify your email address before signing in.',
        'User already registered': 'An account with this email already exists.',
        'Password should be at least 6 characters': 'Password must be at least 6 characters.',
        'Unable to validate email address: invalid format': 'Please enter a valid email address.',
        'Email rate limit exceeded': 'Too many attempts. Please try again later.',
        'For security purposes, you can only request this after':
            'Too many requests. Please wait a moment and try again.',
    };

    // Check for partial matches
    for (const [key, friendly] of Object.entries(errorMap)) {
        if (message.toLowerCase().includes(key.toLowerCase())) {
            return friendly;
        }
    }

    // Generic fallback
    if (message.includes('rate limit') || message.includes('too many')) {
        return 'Too many attempts. Please wait and try again.';
    }

    return message; // Return original if no match
}

// Check if a trip has expired (departure date has passed)
export function isTripExpired(departureDate: string): boolean {
    const departure = new Date(departureDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return departure < today;
}

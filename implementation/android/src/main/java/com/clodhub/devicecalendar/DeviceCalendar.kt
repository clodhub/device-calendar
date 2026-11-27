package com.clodhub.devicecalendar

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.CalendarContract

// A booking added to the device's calendar through the calendar app's own "new event" screen, which needs no
// permission: the person picks the calendar and saves.
object DeviceCalendar {
    fun insertIntent(entry: CalendarEntry): Intent {
        val intent = Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
        for ((key, value) in insertExtras(entry)) {
            when (value) {
                is Long -> intent.putExtra(key, value)
                is Int -> intent.putExtra(key, value)
                else -> intent.putExtra(key, value.toString())
            }
        }
        return intent
    }

    // Opens the screen; false when the device has no calendar app that takes it (then offer the booking's .ics file).
    fun add(context: Context, entry: CalendarEntry): Boolean {
        val intent = insertIntent(entry)
        if (context !is Activity) intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return try {
            context.startActivity(intent)
            true
        } catch (error: ActivityNotFoundException) {
            false
        }
    }
}

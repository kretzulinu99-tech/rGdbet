package com.rgdbet.app.ui

import android.content.Intent
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.rgdbet.app.databinding.ActivityConsentBinding
import com.rgdbet.app.legal.AgeCheck
import com.rgdbet.app.legal.Consent
import java.util.Calendar
import java.util.Locale

/** Primul ecran: data nașterii și acceptarea termenilor, înainte de autentificare sau crearea contului. */
class ConsentActivity : AppCompatActivity() {

    private lateinit var binding: ActivityConsentBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityConsentBinding.inflate(layoutInflater)
        setContentView(binding.root)
        ViewCompat.setOnApplyWindowInsetsListener(binding.root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(b.left, b.top, b.right, b.bottom); WindowInsetsCompat.CONSUMED
        }
        if (Consent.isUnderage(this)) { showDenied(); return }

        Consent.linkify(binding.cbConsentTerms)
        binding.etBirth.addTextChangedListener(birthWatcher)
        binding.btnContinue.setOnClickListener { submit() }
    }

    /** Scrii doar cifrele (ex. 15031990); punctele se pun singure: 15.03.1990. */
    private val birthWatcher = object : TextWatcher {
        private var busy = false
        override fun beforeTextChanged(s: CharSequence?, st: Int, c: Int, a: Int) {}
        override fun onTextChanged(s: CharSequence?, st: Int, b: Int, c: Int) {}
        override fun afterTextChanged(e: Editable?) {
            if (busy || e == null) return
            busy = true
            val d = e.toString().filter { it.isDigit() }.take(8)
            val out = StringBuilder()
            d.forEachIndexed { i, ch -> if (i == 2 || i == 4) out.append('.'); out.append(ch) }
            if (out.toString() != e.toString()) e.replace(0, e.length, out)
            binding.tvConsentError.visibility = View.GONE
            busy = false
        }
    }

    private fun format(y: Int, m: Int, d: Int) = String.format(Locale.ROOT, "%02d.%02d.%d", d, m + 1, y)

    /** (an, lună 0..11, zi) dacă textul e o dată reală ZZ.LL.AAAA, altfel null. */
    private fun parseBirth(): Triple<Int, Int, Int>? {
        val p = binding.etBirth.text.toString().split('.')
        if (p.size != 3 || p[2].length != 4) return null
        val d = p[0].toIntOrNull() ?: return null
        val m = p[1].toIntOrNull() ?: return null
        val y = p[2].toIntOrNull() ?: return null
        val cal = Calendar.getInstance().apply { isLenient = false; clear(); set(y, m - 1, d) }
        return try { cal.timeInMillis; Triple(y, m - 1, d) } catch (e: IllegalArgumentException) { null }
    }

    private fun error(msg: String) {
        binding.tvConsentError.text = msg
        binding.tvConsentError.visibility = View.VISIBLE
    }

    private fun submit() {
        val (y, m, d) = parseBirth() ?: return error("Scrie data nașterii în formatul ZZ.LL.AAAA (ex. 15.03.1990).")
        if (!AgeCheck.isPlausible(y, m, d)) return error("Data nașterii nu este validă.")
        if (!binding.cbConsentTerms.isChecked) return error("Trebuie să accepți termenii ca să continui.")
        // confirmarea apare pentru orice dată, ca o greșeală de selectare să nu blocheze aplicația
        AlertDialog.Builder(this)
            .setTitle("Confirmă data nașterii")
            .setMessage(format(y, m, d))
            .setNegativeButton("Modifică", null)
            .setPositiveButton("Confirm") { _, _ ->
                if (AgeCheck.isAdult(y, m, d)) {
                    Consent.accept(this)
                    startActivity(Intent(this, SplashActivity::class.java))
                    finish()
                } else {
                    Consent.markUnderage(this, AgeCheck.adultFrom(y, m, d))
                    showDenied()
                }
            }
            .show()
    }

    private fun showDenied() {
        binding.groupForm.visibility = View.GONE
        binding.tvConsentInfo.text = "rGdbet este disponibilă doar persoanelor de peste 18 ani. Nu poți folosi aplicația."
    }
}

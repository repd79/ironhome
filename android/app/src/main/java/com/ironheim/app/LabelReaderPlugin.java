package com.ironheim.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Point;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/** Reads the words of a photo inside the phone. The meaning of the words is worked out in src/lib/label.mjs. */
@CapacitorPlugin(name = "LabelReader")
public class LabelReaderPlugin extends Plugin {

    @PluginMethod
    public void read(PluginCall call) {
        Bitmap photo = null;
        try {
            byte[] bytes = Base64.decode(call.getString("image", ""), Base64.DEFAULT);
            photo = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (IllegalArgumentException ignored) {}
        if (photo == null) {
            call.reject("Foto no válida");
            return;
        }
        TextRecognizer reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        reader
            .process(InputImage.fromBitmap(photo, 0))
            .addOnSuccessListener(text -> call.resolve(new JSObject().put("words", words(text))))
            .addOnFailureListener(error -> call.reject("No se pudo leer la foto", error))
            .addOnCompleteListener(done -> reader.close());
    }

    /** Each word as [text, x and y of the left edge, x and y of the right edge, height]. */
    private static JSArray words(Text text) {
        JSArray list = new JSArray();
        for (Text.TextBlock block : text.getTextBlocks()) {
            for (Text.Line line : block.getLines()) {
                for (Text.Element word : line.getElements()) {
                    Point[] c = word.getCornerPoints();
                    if (c == null || c.length < 4) continue;
                    JSArray item = new JSArray();
                    item.put(word.getText());
                    item.put((c[0].x + c[3].x) / 2);
                    item.put((c[0].y + c[3].y) / 2);
                    item.put((c[1].x + c[2].x) / 2);
                    item.put((c[1].y + c[2].y) / 2);
                    item.put((int) Math.round(Math.hypot(c[3].x - c[0].x, c[3].y - c[0].y)));
                    list.put(item);
                }
            }
        }
        return list;
    }
}
